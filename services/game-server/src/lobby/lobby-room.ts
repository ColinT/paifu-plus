import type WebSocket from 'ws';
import type { GameAction } from '@paifu/game-protocol';
import {
  encodeJson,
  getWindDisplayLabelForCompassSeatIndex,
  MatchGamePhase,
  RoomSeatKind,
  ServerMessageType,
  type RoomSeatState,
  type RoomStateServerMessage,
} from '@paifu/game-protocol';
import type { GameRulesetRegistration } from '@paifu/rulesets';
import {
  buildMatchSnapshotFromRecord,
  gameActionFromWire,
  originalSeatFromCompassIndex,
} from '@paifu/riichi-core';
import { ActiveHandKind, type ActiveHandState } from './active-hand-state.js';
import { LobbySlotKind } from './lobby-slot-kind.js';
import {
  appendKyokuLogEvents,
  finishHandIfEnded,
  resetHumanReadyAfterHand,
  runMatchAutomation,
  startActiveHand,
} from './lobby-room-match.js';
import type { SlotState } from './lobby-slot-state.js';
import {
  createKickPlayerOk,
  createLeaveLobbyOk,
  createLobbyRoomFail,
  createLobbyRoomOk,
  type KickPlayerResult,
  type LeaveLobbyResult,
  type LobbyRoomResult,
} from './lobby-room-result.js';
import { getLobbyRoomStateRevision } from './lobby-room-state-digest.js';
import {
  SeatBindingKind,
  type SeatBindingState,
  toSnapshotSeatBindings,
} from './seat-binding-state.js';

export interface RoomPlayer {
  readonly connectionId: string;
  readonly playerId: string;
  readonly displayName: string;
  readonly socket: WebSocket;
  readonly seat: number;
  ready: boolean;
}

export class LobbyRoom {
  readonly players = new Map<string, RoomPlayer>();
  private readonly slots: SlotState[];
  private gamePhase: MatchGamePhase = MatchGamePhase.Waiting;
  private activeHand: ActiveHandState = { kind: ActiveHandKind.Absent };
  private matchRevision = 0;

  constructor(
    readonly roomId: string,
    readonly ruleset: GameRulesetRegistration,
  ) {
    this.slots = Array.from({ length: ruleset.seatCount }, () => ({ kind: LobbySlotKind.Empty }));
  }

  createAsHost(
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): LobbyRoomResult {
    if (this.slots[0]!.kind !== LobbySlotKind.Empty) {
      return createLobbyRoomFail('room already initialized');
    }
    return this.seatHuman(0, connectionId, playerId, displayName, socket);
  }

  join(
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): LobbyRoomResult {
    if (this.players.has(connectionId)) {
      return createLobbyRoomFail('already in room');
    }
    const openSeat = this.slots.findIndex((slot) => slot.kind === LobbySlotKind.Empty);
    if (openSeat < 0) {
      return createLobbyRoomFail('room is full');
    }
    return this.seatHuman(openSeat, connectionId, playerId, displayName, socket);
  }

  leave(connectionId: string): LeaveLobbyResult {
    const player = this.players.get(connectionId);
    if (!player) {
      return createLobbyRoomFail('not in room');
    }
    this.clearHumanSeat(player.seat);
    this.players.delete(connectionId);
    if (this.players.size === 0) {
      return createLeaveLobbyOk(true);
    }
    this.broadcastAll();
    return createLeaveLobbyOk(false);
  }

  setReady(connectionId: string, ready: boolean): LobbyRoomResult {
    if (this.gamePhase !== MatchGamePhase.Waiting) {
      return createLobbyRoomFail('match in progress');
    }
    const player = this.players.get(connectionId);
    if (!player) {
      return createLobbyRoomFail('not seated');
    }
    player.ready = ready;
    const slot = this.slots[player.seat];
    if (slot.kind !== LobbySlotKind.Human) {
      throw new Error('invariant: seated player missing human slot');
    }
    this.slots[player.seat] = { ...slot, ready };
    this.broadcastRoomState();
    return createLobbyRoomOk();
  }

  assignCpu(requesterConnectionId: string, seat: number): LobbyRoomResult {
    const lobby = this.requireLobbyHost(requesterConnectionId);
    if (!lobby.ok) return lobby;
    if (!this.isValidSeatIndex(seat)) {
      return createLobbyRoomFail('invalid seat');
    }
    if (this.slots[seat]!.kind !== LobbySlotKind.Empty) {
      return createLobbyRoomFail('seat is not empty');
    }
    this.slots[seat] = { kind: LobbySlotKind.Cpu };
    this.broadcastRoomState();
    return createLobbyRoomOk();
  }

  unassignCpu(requesterConnectionId: string, seat: number): LobbyRoomResult {
    const lobby = this.requireLobbyHost(requesterConnectionId);
    if (!lobby.ok) return lobby;
    if (!this.isValidSeatIndex(seat)) {
      return createLobbyRoomFail('invalid seat');
    }
    if (this.slots[seat]!.kind !== LobbySlotKind.Cpu) {
      return createLobbyRoomFail('seat is not a CPU');
    }
    this.slots[seat] = { kind: LobbySlotKind.Empty };
    this.broadcastRoomState();
    return createLobbyRoomOk();
  }

  kickPlayer(requesterConnectionId: string, seat: number): KickPlayerResult {
    const lobby = this.requireLobbyHost(requesterConnectionId);
    if (!lobby.ok) return lobby;
    if (!this.isValidSeatIndex(seat)) {
      return createLobbyRoomFail('invalid seat');
    }
    const requester = this.players.get(requesterConnectionId);
    if (requester && requester.seat === seat) {
      return createLobbyRoomFail('cannot kick yourself');
    }
    const slot = this.slots[seat]!;
    if (slot.kind !== LobbySlotKind.Human) {
      return createLobbyRoomFail('seat is not a human player');
    }
    const kicked = this.players.get(slot.connectionId);
    if (kicked) {
      kicked.socket.send(
        encodeJson({
          type: ServerMessageType.RoomKicked,
          roomId: this.roomId,
          reason: 'Removed from the room by the host',
        }),
      );
      this.players.delete(slot.connectionId);
    }
    this.slots[seat] = { kind: LobbySlotKind.Empty };
    this.broadcastRoomState();
    return createKickPlayerOk(slot.connectionId);
  }

  startMatch(requesterConnectionId: string): LobbyRoomResult {
    const lobby = this.requireLobbyHost(requesterConnectionId);
    if (!lobby.ok) return lobby;
    if (!this.getSharedSnapshot().isReadyToStart) {
      return createLobbyRoomFail('not ready to start');
    }
    this.startMatchInternal();
    return createLobbyRoomOk();
  }

  applyGameAction(connectionId: string, action: GameAction): void {
    const player = this.players.get(connectionId);
    if (!player) {
      this.rejectAction(connectionId, 'not seated');
      return;
    }
    if (
      this.activeHand.kind !== ActiveHandKind.Present ||
      this.gamePhase !== MatchGamePhase.Playing
    ) {
      this.rejectAction(connectionId, 'no active hand');
      return;
    }
    const record = this.activeHand.record;
    const matchRuleset = this.ruleset.matchRuleset;
    const engine = matchRuleset.matchEngine;
    const originalSeat = originalSeatFromCompassIndex(player.seat);
    const decoded = gameActionFromWire(record.tileCatalog, action);
    const applied = engine.applyPlayerAction(record, originalSeat, decoded, matchRuleset);
    if (!applied.ok) {
      this.rejectAction(connectionId, applied.error);
      return;
    }
    this.activeHand = appendKyokuLogEvents(this.activeHand, applied.events);
    this.runTableAutomation();
    this.finishHandIfNeeded();
    this.matchRevision += 1;
    this.broadcastAll();
  }

  rejectAction(connectionId: string, reason: string): void {
    const player = this.players.get(connectionId);
    if (!player || player.socket.readyState !== player.socket.OPEN) return;
    player.socket.send(
      encodeJson({
        type: ServerMessageType.ActionRejected,
        roomId: this.roomId,
        reason,
      }),
    );
  }

  private requireLobbyHost(requesterConnectionId: string): LobbyRoomResult {
    if (this.gamePhase !== MatchGamePhase.Waiting) {
      return createLobbyRoomFail('match in progress');
    }
    const requester = this.players.get(requesterConnectionId);
    if (!requester || requester.seat !== 0) {
      return createLobbyRoomFail('only host may do that');
    }
    return createLobbyRoomOk();
  }

  private isValidSeatIndex(seat: number): boolean {
    return Number.isInteger(seat) && seat >= 0 && seat < this.ruleset.seatCount;
  }

  private seatHuman(
    seat: number,
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): LobbyRoomResult {
    this.slots[seat] = {
      kind: LobbySlotKind.Human,
      connectionId,
      playerId,
      displayName,
      ready: false,
    };
    this.players.set(connectionId, {
      connectionId,
      playerId,
      displayName,
      socket,
      seat,
      ready: false,
    });
    this.broadcastRoomState();
    return createLobbyRoomOk();
  }

  private clearHumanSeat(seat: number): void {
    const slot = this.slots[seat]!;
    if (slot.kind === LobbySlotKind.Human) {
      this.slots[seat] = { kind: LobbySlotKind.Empty };
    }
  }

  private startMatchInternal(): void {
    this.activeHand = startActiveHand(
      this.roomId,
      this.ruleset.seatCount,
      this.ruleset.matchRuleset,
    );
    this.gamePhase = MatchGamePhase.Playing;
    this.matchRevision += 1;
    this.runTableAutomation();
    this.finishHandIfNeeded();
    this.broadcastAll();
  }

  private runTableAutomation(): void {
    runMatchAutomation({
      ruleset: this.ruleset,
      slots: this.slots,
      gamePhase: this.gamePhase,
      getActiveHand: () => this.activeHand,
      setActiveHand: (activeHand) => {
        this.activeHand = activeHand;
      },
    });
  }

  private finishHandIfNeeded(): void {
    const outcome = finishHandIfEnded(this.activeHand, this.ruleset.matchRuleset);
    if (outcome.kind === 'unchanged') return;

    this.activeHand = outcome.activeHand;
    this.gamePhase = outcome.gamePhaseAfterBroadcast;
    this.matchRevision += 1;
    this.broadcastSnapshots();

    this.activeHand = { kind: ActiveHandKind.Absent };
    this.gamePhase = MatchGamePhase.Waiting;
    resetHumanReadyAfterHand(this.slots);
    for (const slot of this.slots) {
      if (slot.kind === LobbySlotKind.Human) {
        const player = this.players.get(slot.connectionId);
        if (player) {
          player.ready = false;
        }
      }
    }
    this.broadcastRoomState();
  }

  private getSeatSnapshots(): readonly { occupied: boolean; ready: boolean }[] {
    return this.slots.map((slot) => {
      if (slot.kind === LobbySlotKind.Empty) {
        return { occupied: false, ready: false };
      }
      if (slot.kind === LobbySlotKind.Cpu) {
        return { occupied: true, ready: true };
      }
      return { occupied: true, ready: slot.ready };
    });
  }

  private getSeatsForWire(): RoomSeatState[] {
    return this.slots.map((slot) => {
      if (slot.kind === LobbySlotKind.Empty) {
        return { occupied: false };
      }
      if (slot.kind === LobbySlotKind.Cpu) {
        return { occupied: true, kind: RoomSeatKind.Cpu, ready: true };
      }
      return {
        occupied: true,
        kind: RoomSeatKind.Human,
        playerId: slot.playerId,
        displayName: slot.displayName,
        ready: slot.ready,
      };
    });
  }

  private getSharedSnapshot() {
    const seats = this.getSeatsForWire();
    const isReadyToStart = this.ruleset.isReadyToStart(this.getSeatSnapshots());
    const revision = getLobbyRoomStateRevision({
      rulesetId: this.ruleset.id,
      seatCount: this.ruleset.seatCount,
      seats,
      hostSeat: 0,
      isReadyToStart,
      gamePhase: this.gamePhase,
    });
    return { seats, isReadyToStart, revision };
  }

  private getRoomStatePayload(viewerConnectionId: string): RoomStateServerMessage {
    const viewer = this.players.get(viewerConnectionId);
    if (!viewer) {
      throw new Error('room state broadcast for unknown connection');
    }
    const { seats, isReadyToStart, revision } = this.getSharedSnapshot();
    return {
      type: ServerMessageType.RoomState as const,
      roomId: this.roomId,
      revision,
      rulesetId: this.ruleset.id,
      seatCount: this.ruleset.seatCount,
      seats,
      hostSeat: 0,
      selfSeat: viewer.seat,
      isReadyToStart,
      gamePhase: this.gamePhase,
    };
  }

  private seatBindings(): SeatBindingState[] {
    return this.slots.map((slot, chairIndex) => {
      const originalSeat = originalSeatFromCompassIndex(chairIndex);
      if (slot.kind === LobbySlotKind.Cpu) {
        return {
          kind: SeatBindingKind.Bound,
          originalSeat,
          playerId: `cpu-${chairIndex}`,
          displayName: `CPU ${getWindDisplayLabelForCompassSeatIndex(chairIndex)}`,
        };
      }
      if (slot.kind === LobbySlotKind.Human) {
        const player = this.players.get(slot.connectionId);
        if (!player) {
          return { kind: SeatBindingKind.Vacant };
        }
        return {
          kind: SeatBindingKind.Bound,
          originalSeat,
          playerId: player.playerId,
          displayName: player.displayName,
        };
      }
      return { kind: SeatBindingKind.Vacant };
    });
  }

  private broadcastAll(): void {
    this.broadcastRoomState();
    if (
      this.activeHand.kind === ActiveHandKind.Present &&
      (this.gamePhase === MatchGamePhase.Playing || this.gamePhase === MatchGamePhase.HandEnd)
    ) {
      this.broadcastSnapshots();
    }
  }

  private broadcastRoomState(): void {
    for (const player of this.players.values()) {
      const message = encodeJson(this.getRoomStatePayload(player.connectionId));
      if (player.socket.readyState === player.socket.OPEN) {
        player.socket.send(message);
      }
    }
  }

  private broadcastSnapshots(): void {
    if (this.activeHand.kind !== ActiveHandKind.Present) return;
    const matchRuleset = this.ruleset.matchRuleset;
    const record = this.activeHand.record;
    const seatBindings = toSnapshotSeatBindings(this.seatBindings());
    for (const player of this.players.values()) {
      const snapshot = buildMatchSnapshotFromRecord(
        this.ruleset.id,
        this.matchRevision,
        this.gamePhase,
        seatBindings,
        record,
        originalSeatFromCompassIndex(player.seat),
        matchRuleset,
      );
      const message = encodeJson({
        type: ServerMessageType.MatchSnapshot,
        roomId: this.roomId,
        snapshot,
      });
      if (player.socket.readyState === player.socket.OPEN) {
        player.socket.send(message);
      }
    }
  }
}
