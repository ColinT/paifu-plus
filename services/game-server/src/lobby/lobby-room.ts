import type WebSocket from 'ws';
import type { GameAction } from '@paifu/game-protocol';
import {
  encodeJson,
  getSentenceCaseUserMessage,
  MatchGamePhase,
  RoomSeatKind,
  ServerMessageType,
  type RoomSeatState,
  type RoomStateServerMessage,
} from '@paifu/game-protocol';
import type { RegisteredMatchRuleset } from '@paifu/rulesets';
import { gameActionFromWire, getOriginalSeatForLobbyChairIndex } from '@paifu/riichi-core';
import { ActiveHandKind, type ActiveHandState } from './active-hand-state.js';
import { FinishHandOutcomeKind } from './finish-hand-outcome-kind.js';
import { LobbySlotKind } from './lobby-slot-kind.js';
import {
  completeHandEndAfterDismiss,
  dismissHandEndForSeat,
  getActiveHandWithKyokuLogEvents,
  finishHandIfEnded,
  getHandEndReviewFromActiveHand,
  isHandEndDismissComplete,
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
import { broadcastMatchSnapshots } from './lobby-room-snapshots.js';
import { getLobbyRoomStateRevision } from './lobby-room-state-digest.js';

export interface RoomPlayer {
  readonly connectionId: string;
  readonly playerId: string;
  readonly displayName: string;
  readonly socket: WebSocket;
  readonly seat: number;
  isReady: boolean;
}

export class LobbyRoom {
  readonly players = new Map<string, RoomPlayer>();
  private readonly slots: SlotState[];
  private gamePhase: MatchGamePhase = MatchGamePhase.Waiting;
  private activeHand: ActiveHandState = { kind: ActiveHandKind.Absent };
  private matchRevision = 0;
  private isTableAutomationInFlight = false;

  constructor(
    readonly roomId: string,
    readonly ruleset: RegisteredMatchRuleset,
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

  reconnectHuman(
    priorConnectionId: string,
    connectionId: string,
    socket: WebSocket,
  ): LobbyRoomResult {
    const player = this.players.get(priorConnectionId);
    if (!player) {
      return createLobbyRoomFail('not in room');
    }
    this.players.delete(priorConnectionId);
    this.players.set(connectionId, {
      ...player,
      connectionId,
      socket,
    });
    const slot = this.slots[player.seat]!;
    if (slot.kind !== LobbySlotKind.Human || slot.connectionId !== priorConnectionId) {
      return createLobbyRoomFail('seat state mismatch on reconnect');
    }
    this.slots[player.seat] = {
      ...slot,
      connectionId,
    };
    socket.send(encodeJson(this.getRoomStatePayload(connectionId)));
    this.sendMatchSnapshotToSeat(player.seat, socket);
    return createLobbyRoomOk();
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

  setReady(connectionId: string, isReady: boolean): LobbyRoomResult {
    if (this.gamePhase !== MatchGamePhase.Waiting) {
      return createLobbyRoomFail('match in progress');
    }
    const player = this.players.get(connectionId);
    if (!player) {
      return createLobbyRoomFail('not seated');
    }
    player.isReady = isReady;
    const slot = this.slots[player.seat];
    if (slot.kind !== LobbySlotKind.Human) {
      throw new Error('invariant: seated player missing human slot');
    }
    this.slots[player.seat] = { ...slot, isReady };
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
    const matchRuleset = this.ruleset;
    const engine = matchRuleset.matchEngine;
    const originalSeat = getOriginalSeatForLobbyChairIndex(
      record.match.originalSeatByLobbyChairIndex,
      player.seat,
    );
    const decoded = gameActionFromWire(record.tileCatalog, action);
    const applied = engine.applyPlayerAction(record, originalSeat, decoded, matchRuleset);
    if (!applied.ok) {
      this.rejectAction(connectionId, applied.error);
      return;
    }
    this.activeHand = getActiveHandWithKyokuLogEvents(this.activeHand, applied.events);
    this.finishHandIfNeeded();
    this.matchRevision += 1;
    this.broadcastAll();
    this.runTableAutomation();
  }

  rejectAction(connectionId: string, reason: string): void {
    const player = this.players.get(connectionId);
    if (!player || player.socket.readyState !== player.socket.OPEN) return;
    player.socket.send(
      encodeJson({
        type: ServerMessageType.ActionRejected,
        roomId: this.roomId,
        reason: getSentenceCaseUserMessage(reason),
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
      isReady: false,
    };
    this.players.set(connectionId, {
      connectionId,
      playerId,
      displayName,
      socket,
      seat,
      isReady: false,
    });
    this.broadcastRoomState();
    this.sendMatchSnapshotToSeat(seat, socket);
    return createLobbyRoomOk();
  }

  private clearHumanSeat(seat: number): void {
    const slot = this.slots[seat]!;
    if (slot.kind === LobbySlotKind.Human) {
      this.slots[seat] = { kind: LobbySlotKind.Empty };
    }
  }

  private startMatchInternal(): void {
    this.activeHand = startActiveHand(this.roomId, this.ruleset.seatCount, this.ruleset);
    this.gamePhase = MatchGamePhase.Playing;
    this.matchRevision += 1;
    this.finishHandIfNeeded();
    this.broadcastAll();
    this.runTableAutomation();
  }

  /**
   * Fire-and-forget: advances CPU seats one action at a time, broadcasting and pausing for
   * {@link MatchRuleset.cpuMoveDelayMilliseconds} after each one so the table reads as CPU seats
   * "thinking" rather than snapping through every pending move at once.
   */
  private runTableAutomation(): void {
    if (this.isTableAutomationInFlight) {
      return;
    }
    this.isTableAutomationInFlight = true;
    runMatchAutomation({
      ruleset: this.ruleset,
      slots: this.slots,
      gamePhase: this.gamePhase,
      getActiveHand: () => this.activeHand,
      setActiveHand: (activeHand) => {
        this.activeHand = activeHand;
      },
      onCpuActionApplied: () => {
        this.matchRevision += 1;
        this.broadcastAll();
      },
    })
      .catch((error: unknown) => {
        console.error('CPU table automation failed', error);
      })
      .finally(() => {
        this.isTableAutomationInFlight = false;
        this.finishHandIfNeeded();
        this.matchRevision += 1;
        this.broadcastAll();
      });
  }

  dismissHandEnd(connectionId: string): void {
    const player = this.players.get(connectionId);
    if (!player || this.gamePhase !== MatchGamePhase.HandEnd) {
      return;
    }
    if (this.activeHand.kind !== ActiveHandKind.Present) {
      return;
    }
    const originalSeat = getOriginalSeatForLobbyChairIndex(
      this.activeHand.record.match.originalSeatByLobbyChairIndex,
      player.seat,
    );
    this.activeHand = dismissHandEndForSeat(this.activeHand, originalSeat);
    this.tryCompleteHandEndDismiss();
  }

  private tryCompleteHandEndDismiss(): void {
    if (
      this.activeHand.kind !== ActiveHandKind.Present ||
      this.activeHand.pendingAfterHandEnd === undefined
    ) {
      return;
    }
    this.matchRevision += 1;
    this.broadcastSnapshots();
    const pending = this.activeHand.pendingAfterHandEnd;
    if (
      !isHandEndDismissComplete(
        this.slots,
        this.activeHand.record.match.originalSeatByLobbyChairIndex,
        pending.dismissedOriginalSeats,
      )
    ) {
      return;
    }
    const completed = completeHandEndAfterDismiss(this.activeHand);
    this.activeHand = completed.activeHand;
    if (completed.isMatchEnded) {
      this.gamePhase = MatchGamePhase.Waiting;
      resetHumanReadyAfterHand(this.slots);
      for (const slot of this.slots) {
        if (slot.kind === LobbySlotKind.Human) {
          const human = this.players.get(slot.connectionId);
          if (human) {
            human.isReady = false;
          }
        }
      }
      this.matchRevision += 1;
      this.broadcastRoomState();
      return;
    }
    this.gamePhase = MatchGamePhase.Playing;
    this.matchRevision += 1;
    this.broadcastAll();
    this.runTableAutomation();
  }

  private finishHandIfNeeded(): void {
    const outcome = finishHandIfEnded(this.activeHand, this.ruleset, this.slots);
    if (outcome.kind === FinishHandOutcomeKind.Unchanged) return;

    this.activeHand = outcome.activeHand;
    this.gamePhase = outcome.gamePhaseAfterBroadcast;
    this.matchRevision += 1;
    this.broadcastSnapshots();
    this.tryCompleteHandEndDismiss();
  }

  private getSeatSnapshots(): readonly { occupied: boolean; isReady: boolean }[] {
    return this.slots.map((slot) => {
      if (slot.kind === LobbySlotKind.Empty) {
        return { occupied: false, isReady: false };
      }
      if (slot.kind === LobbySlotKind.Cpu) {
        return { occupied: true, isReady: true };
      }
      return { occupied: true, isReady: slot.isReady };
    });
  }

  private getSeatsForWire(): RoomSeatState[] {
    return this.slots.map((slot) => {
      if (slot.kind === LobbySlotKind.Empty) {
        return { occupied: false };
      }
      if (slot.kind === LobbySlotKind.Cpu) {
        return { occupied: true, kind: RoomSeatKind.Cpu, isReady: true };
      }
      return {
        occupied: true,
        kind: RoomSeatKind.Human,
        playerId: slot.playerId,
        displayName: slot.displayName,
        isReady: slot.isReady,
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

  private sendMatchSnapshotToSeat(seat: number, socket: WebSocket): void {
    if (this.activeHand.kind !== ActiveHandKind.Present) {
      return;
    }
    if (this.gamePhase !== MatchGamePhase.Playing && this.gamePhase !== MatchGamePhase.HandEnd) {
      return;
    }
    broadcastMatchSnapshots({
      roomId: this.roomId,
      ruleset: this.ruleset,
      matchRevision: this.matchRevision,
      gamePhase: this.gamePhase,
      activeHand: this.activeHand,
      slots: this.slots,
      getHumanProfile: (connectionId) => {
        const player = this.players.get(connectionId);
        if (!player) return undefined;
        return { playerId: player.playerId, displayName: player.displayName };
      },
      recipients: [{ lobbyChairIndex: seat, socket }],
    });
  }

  private broadcastSnapshots(): void {
    if (this.activeHand.kind !== ActiveHandKind.Present) return;
    broadcastMatchSnapshots({
      roomId: this.roomId,
      ruleset: this.ruleset,
      matchRevision: this.matchRevision,
      gamePhase: this.gamePhase,
      activeHand: this.activeHand,
      slots: this.slots,
      getHumanProfile: (connectionId) => {
        const player = this.players.get(connectionId);
        if (!player) return undefined;
        return { playerId: player.playerId, displayName: player.displayName };
      },
      recipients: [...this.players.values()].map((player) => ({
        lobbyChairIndex: player.seat,
        socket: player.socket,
      })),
    });
  }
}
