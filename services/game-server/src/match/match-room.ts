import type WebSocket from 'ws';
import {
  encodeJson,
  KyokuTurnPhase,
  MatchGamePhase,
  RoomLobbySeatKind,
  ServerMessageType,
} from '@paifu/game-protocol';
import type { GameAction } from '@paifu/game-protocol';
import {
  buildMatchSnapshotFromRecord,
  gameActionFromWire,
  originalSeatFromWireSeat,
  type MatchRecord,
  type OriginalSeat,
  type RiichiRuleset,
  type SeatIndex,
  type TileGameAction,
} from '@paifu/riichi-core';

export interface RoomPlayer {
  readonly connectionId: string;
  readonly playerId: string;
  readonly displayName: string;
  readonly socket: WebSocket;
  seat: SeatIndex | null;
}

type SlotState =
  | { kind: RoomLobbySeatKind.Empty }
  | { kind: RoomLobbySeatKind.Human; connectionId: string }
  | { kind: RoomLobbySeatKind.Cpu };

const COMPASS = ['East', 'South', 'West', 'North'] as const;

export class MatchRoom {
  revision = 0;
  readonly players = new Map<string, RoomPlayer>();
  readonly slots: SlotState[] = [
    { kind: RoomLobbySeatKind.Empty },
    { kind: RoomLobbySeatKind.Empty },
    { kind: RoomLobbySeatKind.Empty },
    { kind: RoomLobbySeatKind.Empty },
  ];
  hostConnectionId: string | null = null;
  record: MatchRecord | null = null;
  gamePhase: MatchGamePhase = MatchGamePhase.Waiting;

  constructor(
    readonly roomId: string,
    readonly ruleset: RiichiRuleset,
  ) {}

  createAsHost(
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): string | null {
    if (this.hostConnectionId !== null) return 'room already exists';
    this.hostConnectionId = connectionId;
    return this.seatHuman(0 as SeatIndex, connectionId, playerId, displayName, socket);
  }

  join(
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): string | null {
    if (this.players.has(connectionId)) return null;
    const openSeat = this.slots.findIndex((slot) => slot.kind === RoomLobbySeatKind.Empty);
    if (openSeat < 0) return 'room is full';
    return this.seatHuman(openSeat as SeatIndex, connectionId, playerId, displayName, socket);
  }

  assignCpu(requesterConnectionId: string, seat: SeatIndex): string | null {
    if (this.hostConnectionId !== requesterConnectionId) return 'only host may assign CPU';
    if (this.gamePhase !== MatchGamePhase.Waiting) return 'match already started';
    if (this.slots[seat].kind !== RoomLobbySeatKind.Empty) return 'seat is not empty';
    this.slots[seat] = { kind: RoomLobbySeatKind.Cpu };
    this.bumpRevision();
    this.broadcastAll();
    this.tryStartMatch();
    return null;
  }

  leave(connectionId: string): void {
    const player = this.players.get(connectionId);
    if (!player) return;
    if (player.seat !== null) {
      this.slots[player.seat] = { kind: RoomLobbySeatKind.Empty };
    }
    this.players.delete(connectionId);
    if (this.hostConnectionId === connectionId) {
      this.hostConnectionId = null;
    }
    this.bumpRevision();
    this.broadcastAll();
  }

  applyGameAction(connectionId: string, action: GameAction): void {
    const player = this.players.get(connectionId);
    if (!player || player.seat === null) {
      this.sendRejected(connectionId, this.roomId, 'not seated in this room');
      return;
    }
    if (!this.record || this.gamePhase !== MatchGamePhase.Playing) {
      this.sendRejected(connectionId, this.roomId, 'no active hand');
      return;
    }
    const engine = this.ruleset.matchEngine;
    const originalSeat = originalSeatFromWireSeat(player.seat);
    const decoded = gameActionFromWire(this.record.tileCatalog, action);
    const applied = engine.applyPlayerAction(this.record, originalSeat, decoded, this.ruleset);
    if (!applied.ok) {
      this.sendRejected(connectionId, this.roomId, applied.error);
      return;
    }
    this.appendLogEvents([...applied.events]);
    this.runCpuTurns();
    this.finishHandIfNeeded();
    this.bumpRevision();
    this.broadcastAll();
  }

  private seatHuman(
    seat: SeatIndex,
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): string | null {
    this.slots[seat] = { kind: RoomLobbySeatKind.Human, connectionId };
    this.players.set(connectionId, {
      connectionId,
      playerId,
      displayName,
      socket,
      seat,
    });
    this.bumpRevision();
    this.broadcastAll();
    this.tryStartMatch();
    return null;
  }

  private tryStartMatch(): void {
    if (!this.allSeatsFilled() || this.gamePhase !== MatchGamePhase.Waiting) return;
    this.startMatch(`${this.roomId}:${Date.now()}`);
  }

  private allSeatsFilled(): boolean {
    return this.slots.every((slot) => slot.kind !== RoomLobbySeatKind.Empty);
  }

  private appendLogEvents(events: readonly import('@paifu/riichi-core').KyokuEvent[]): void {
    if (!this.record || events.length === 0) return;
    this.record = {
      ...this.record,
      kyokuLog: [...this.record.kyokuLog, ...events],
    };
  }

  private finishHandIfNeeded(): void {
    if (!this.record) return;
    const engine = this.ruleset.matchEngine;
    const kyoku = engine.project(this.record, this.ruleset);
    if (kyoku.phase !== KyokuTurnPhase.Ended) return;

    const ended = engine.endKyoku(this.record, this.ruleset);
    if ('error' in ended) {
      throw new Error(ended.error);
    }
    this.record = {
      ...this.record,
      match: ended.match,
      kyokuLog: [...this.record.kyokuLog, ...ended.handEndEvents],
    };
    this.gamePhase = MatchGamePhase.HandEnd;
  }

  private startMatch(seed: string): void {
    const engine = this.ruleset.matchEngine;
    const startingScores = new Map<OriginalSeat, number>();
    for (const seat of [0, 1, 2, 3] as const) {
      startingScores.set(originalSeatFromWireSeat(seat), this.ruleset.startingScore);
    }
    const started = engine.startMatch({ seed, startingScores }, this.ruleset);
    this.record = {
      ...started.record,
      kyokuLog: [...started.events],
    };
    this.gamePhase = MatchGamePhase.Playing;
    this.runCpuTurns();
    this.finishHandIfNeeded();
    this.bumpRevision();
    this.broadcastAll();
  }

  private runCpuTurns(): void {
    if (!this.record || this.gamePhase !== MatchGamePhase.Playing) return;
    const engine = this.ruleset.matchEngine;
    for (let guard = 0; guard < 200; guard += 1) {
      const kyoku = engine.project(this.record, this.ruleset);
      if (kyoku.phase === KyokuTurnPhase.Ended || kyoku.turnSeat === null) break;
      const seat = kyoku.turnSeat;
      if (this.slots[seat].kind !== RoomLobbySeatKind.Cpu) break;
      const original = originalSeatFromWireSeat(seat);
      const legal = engine.legalTileActions(this.record, original, this.ruleset);
      if (legal.length === 0) break;
      const action = pickRandom(legal);
      const applied = engine.applyPlayerAction(this.record, original, action, this.ruleset);
      if (!applied.ok) break;
      this.appendLogEvents([...applied.events]);
    }
  }

  private seatBindings(): ({ seat: SeatIndex; playerId: string; displayName: string } | null)[] {
    return this.slots.map((slot, index) => {
      const seat = index as SeatIndex;
      if (slot.kind === RoomLobbySeatKind.Cpu) {
        return { seat, playerId: `cpu-${seat}`, displayName: `CPU ${COMPASS[seat]}` };
      }
      if (slot.kind === RoomLobbySeatKind.Human) {
        const player = this.players.get(slot.connectionId);
        if (!player || player.seat === null) return null;
        return {
          seat: player.seat,
          playerId: player.playerId,
          displayName: player.displayName,
        };
      }
      return null;
    });
  }

  private bumpRevision(): void {
    this.revision += 1;
  }

  private roomStatePayload(viewerConnectionId: string | null) {
    const viewer = viewerConnectionId ? this.players.get(viewerConnectionId) : null;
    const seatKinds = this.slots.map((slot) => slot.kind) as [
      RoomLobbySeatKind,
      RoomLobbySeatKind,
      RoomLobbySeatKind,
      RoomLobbySeatKind,
    ];
    return {
      type: ServerMessageType.RoomState,
      roomId: this.roomId,
      revision: this.revision,
      rulesetId: this.ruleset.id,
      gamePhase: this.gamePhase,
      hostSeat: 0,
      seatKinds,
      selfSeat: viewer?.seat ?? null,
      allSeatsFilled: this.allSeatsFilled(),
    } satisfies import('@paifu/game-protocol').RoomStateServerMessage;
  }

  broadcastAll(): void {
    this.broadcastRoomState();
    this.broadcastSnapshots();
  }

  private broadcastRoomState(): void {
    for (const player of this.players.values()) {
      const msg = encodeJson(this.roomStatePayload(player.connectionId));
      if (player.socket.readyState === player.socket.OPEN) {
        player.socket.send(msg);
      }
    }
  }

  broadcastSnapshots(): void {
    const seatBindings = this.seatBindings();
    for (const player of this.players.values()) {
      const snapshot = buildMatchSnapshotFromRecord(
        this.ruleset.id,
        this.revision,
        this.gamePhase,
        seatBindings,
        this.record,
        player.seat,
        this.ruleset,
      );
      const msg = encodeJson({
        type: ServerMessageType.MatchSnapshot,
        roomId: this.roomId,
        snapshot,
      });
      if (player.socket.readyState === player.socket.OPEN) {
        player.socket.send(msg);
      }
    }
  }

  private sendRejected(connectionId: string, roomId: string, reason: string): void {
    const player = this.players.get(connectionId);
    if (!player || player.socket.readyState !== player.socket.OPEN) return;
    player.socket.send(
      encodeJson({
        type: ServerMessageType.ActionRejected,
        roomId,
        reason,
      }),
    );
  }
}

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}
