import type WebSocket from 'ws';
import type { GameAction } from '@paifu/game-protocol';
import {
  encodeJson,
  KyokuTurnPhase,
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
  originalSeatFromWireSeat,
  type KyokuEvent,
  type KyokuState,
  type MatchRecord,
  type OriginalSeat,
  type SeatIndex,
} from '@paifu/riichi-core';
import {
  createLeaveLobbyOk,
  createLobbyRoomFail,
  createLobbyRoomOk,
  type LeaveLobbyResult,
  type LobbyRoomResult,
} from './lobby-room-result.js';
import { getLobbyRoomStateRevision } from './lobby-room-state-digest.js';

const COMPASS = ['East', 'South', 'West', 'North'] as const;

export interface RoomPlayer {
  readonly connectionId: string;
  readonly playerId: string;
  readonly displayName: string;
  readonly socket: WebSocket;
  readonly seat: number;
  ready: boolean;
}

type SlotState =
  | { readonly kind: 'empty' }
  | {
      readonly kind: 'human';
      readonly connectionId: string;
      readonly playerId: string;
      readonly displayName: string;
      readonly ready: boolean;
    }
  | { readonly kind: 'cpu' };

export class LobbyRoom {
  readonly players = new Map<string, RoomPlayer>();
  private readonly slots: SlotState[];
  private gamePhase: MatchGamePhase = MatchGamePhase.Waiting;
  private record: MatchRecord | null = null;
  private matchRevision = 0;

  constructor(
    readonly roomId: string,
    readonly ruleset: GameRulesetRegistration,
  ) {
    this.slots = Array.from({ length: ruleset.seatCount }, () => ({ kind: 'empty' }));
  }

  createAsHost(
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): LobbyRoomResult {
    if (this.slots[0]!.kind !== 'empty') {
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
    const openSeat = this.slots.findIndex((slot) => slot.kind === 'empty');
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
    if (slot.kind !== 'human') {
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
    if (this.slots[seat]!.kind !== 'empty') {
      return createLobbyRoomFail('seat is not empty');
    }
    this.slots[seat] = { kind: 'cpu' };
    this.broadcastRoomState();
    return createLobbyRoomOk();
  }

  unassignCpu(requesterConnectionId: string, seat: number): LobbyRoomResult {
    const lobby = this.requireLobbyHost(requesterConnectionId);
    if (!lobby.ok) return lobby;
    if (!this.isValidSeatIndex(seat)) {
      return createLobbyRoomFail('invalid seat');
    }
    if (this.slots[seat]!.kind !== 'cpu') {
      return createLobbyRoomFail('seat is not a CPU');
    }
    this.slots[seat] = { kind: 'empty' };
    this.broadcastRoomState();
    return createLobbyRoomOk();
  }

  kickPlayer(
    requesterConnectionId: string,
    seat: number,
  ): LobbyRoomResult & { kickedConnectionId?: string } {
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
    if (slot.kind !== 'human') {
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
    this.slots[seat] = { kind: 'empty' };
    this.broadcastRoomState();
    return { ...createLobbyRoomOk(), kickedConnectionId: slot.connectionId };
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
    if (!this.record || this.gamePhase !== MatchGamePhase.Playing) {
      this.rejectAction(connectionId, 'no active hand');
      return;
    }
    const matchRuleset = this.ruleset.matchRuleset;
    const engine = matchRuleset.matchEngine;
    const originalSeat = originalSeatFromWireSeat(player.seat as SeatIndex);
    const decoded = gameActionFromWire(this.record.tileCatalog, action);
    const applied = engine.applyPlayerAction(this.record, originalSeat, decoded, matchRuleset);
    if (!applied.ok) {
      this.rejectAction(connectionId, applied.error);
      return;
    }
    this.appendLogEvents([...applied.events]);
    this.runCpuTurns();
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
      kind: 'human',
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
    if (slot.kind === 'human') {
      this.slots[seat] = { kind: 'empty' };
    }
  }

  private startMatchInternal(): void {
    const matchRuleset = this.ruleset.matchRuleset;
    const engine = matchRuleset.matchEngine;
    const startingScores = new Map<OriginalSeat, number>();
    for (let seat = 0; seat < this.ruleset.seatCount; seat += 1) {
      startingScores.set(originalSeatFromWireSeat(seat as SeatIndex), matchRuleset.startingScore);
    }
    const started = engine.startMatch(
      { seed: `${this.roomId}:${Date.now()}`, startingScores },
      matchRuleset,
    );
    this.record = {
      ...started.record,
      kyokuLog: [...started.events],
    };
    this.gamePhase = MatchGamePhase.Playing;
    this.matchRevision += 1;
    this.runCpuTurns();
    this.finishHandIfNeeded();
    this.broadcastAll();
  }

  private appendLogEvents(events: readonly KyokuEvent[]): void {
    if (!this.record || events.length === 0) return;
    this.record = {
      ...this.record,
      kyokuLog: [...this.record.kyokuLog, ...events],
    };
  }

  private finishHandIfNeeded(): void {
    if (!this.record) return;
    const matchRuleset = this.ruleset.matchRuleset;
    const engine = matchRuleset.matchEngine;
    const kyoku = engine.project(this.record, matchRuleset);
    if (kyoku.phase !== KyokuTurnPhase.Ended) return;

    const ended = engine.endKyoku(this.record, matchRuleset);
    if ('error' in ended) {
      throw new Error(ended.error);
    }
    this.record = {
      ...this.record,
      match: ended.match,
      kyokuLog: [...this.record.kyokuLog, ...ended.handEndEvents],
    };
    this.gamePhase = MatchGamePhase.HandEnd;
    this.matchRevision += 1;
    this.broadcastSnapshots();

    this.record = null;
    this.gamePhase = MatchGamePhase.Waiting;
    for (let index = 0; index < this.slots.length; index += 1) {
      const slot = this.slots[index]!;
      if (slot.kind === 'human') {
        const updated = { ...slot, ready: false };
        this.slots[index] = updated;
        const player = this.players.get(slot.connectionId);
        if (player) {
          player.ready = false;
        }
      }
    }
    this.broadcastRoomState();
  }

  private runCpuTurns(): void {
    if (!this.record || this.gamePhase !== MatchGamePhase.Playing) return;
    const matchRuleset = this.ruleset.matchRuleset;
    const engine = matchRuleset.matchEngine;
    for (let guard = 0; guard < 200; guard += 1) {
      const kyoku: KyokuState = engine.project(this.record, matchRuleset);
      if (kyoku.phase === KyokuTurnPhase.Ended || kyoku.turnSeat === null) break;
      const seat = kyoku.turnSeat;
      if (this.slots[seat]!.kind !== 'cpu') break;
      const original = originalSeatFromWireSeat(seat);
      const legal = engine.legalTileActions(this.record, original, matchRuleset);
      if (legal.length === 0) break;
      const action = pickRandom(legal);
      const applied = engine.applyPlayerAction(this.record, original, action, matchRuleset);
      if (!applied.ok) break;
      this.appendLogEvents([...applied.events]);
    }
  }

  private getSeatSnapshots(): readonly { occupied: boolean; ready: boolean }[] {
    return this.slots.map((slot) => {
      if (slot.kind === 'empty') {
        return { occupied: false, ready: false };
      }
      if (slot.kind === 'cpu') {
        return { occupied: true, ready: true };
      }
      return { occupied: true, ready: slot.ready };
    });
  }

  private getSeatsForWire(): RoomSeatState[] {
    return this.slots.map((slot) => {
      if (slot.kind === 'empty') {
        return { occupied: false };
      }
      if (slot.kind === 'cpu') {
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

  private seatBindings(): ({ seat: SeatIndex; playerId: string; displayName: string } | null)[] {
    return this.slots.map((slot, index) => {
      const seat = index as SeatIndex;
      if (slot.kind === 'cpu') {
        return { seat, playerId: `cpu-${seat}`, displayName: `CPU ${COMPASS[seat]}` };
      }
      if (slot.kind === 'human') {
        const player = this.players.get(slot.connectionId);
        if (!player) return null;
        return {
          seat: player.seat as SeatIndex,
          playerId: player.playerId,
          displayName: player.displayName,
        };
      }
      return null;
    });
  }

  private broadcastAll(): void {
    this.broadcastRoomState();
    if (
      this.record &&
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
    if (!this.record) return;
    const matchRuleset = this.ruleset.matchRuleset;
    const seatBindings = this.seatBindings();
    for (const player of this.players.values()) {
      const snapshot = buildMatchSnapshotFromRecord(
        this.ruleset.id,
        this.matchRevision,
        this.gamePhase,
        seatBindings,
        this.record,
        player.seat as SeatIndex,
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

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}
