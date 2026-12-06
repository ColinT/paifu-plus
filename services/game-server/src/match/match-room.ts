import type WebSocket from 'ws';
import {
  encodeJson,
  ServerMessageType,
  KyokuTurnPhase,
  MatchGamePhase,
} from '@paifu/game-protocol';
import {
  buildMatchSnapshotFromRecord,
  gameActionFromWire,
  originalSeatFromWireSeat,
  type KyokuState,
  type MatchRecord,
  type OriginalSeat,
  type RiichiRuleset,
  type SeatIndex,
} from '@paifu/riichi-core';
import type { GameAction } from '@paifu/game-protocol';

export interface RoomPlayer {
  readonly connectionId: string;
  readonly playerId: string;
  readonly displayName: string;
  readonly socket: WebSocket;
  seat: SeatIndex | null;
}

export class MatchRoom {
  revision = 0;
  readonly players = new Map<string, RoomPlayer>();
  readonly seats: (string | null)[] = [null, null, null, null];
  record: MatchRecord | null = null;
  gamePhase: MatchGamePhase = MatchGamePhase.Waiting;

  constructor(
    readonly roomId: string,
    readonly ruleset: RiichiRuleset,
  ) {}

  join(
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): string | null {
    if (this.players.has(connectionId)) return null;
    const openSeat = this.seats.findIndex((connectionIdAtSeat) => connectionIdAtSeat === null);
    if (openSeat < 0) return 'room is full';
    const seat = openSeat as SeatIndex;
    this.seats[seat] = connectionId;
    this.players.set(connectionId, { connectionId, playerId, displayName, socket, seat });
    this.bumpRevision();
    this.broadcastSnapshots();
    if (this.occupiedSeats() === 4 && this.gamePhase === MatchGamePhase.Waiting) {
      this.startMatch(`${this.roomId}:${Date.now()}`);
    }
    return null;
  }

  leave(connectionId: string): void {
    const player = this.players.get(connectionId);
    if (!player) return;
    if (player.seat !== null) this.seats[player.seat] = null;
    this.players.delete(connectionId);
    this.bumpRevision();
    this.broadcastSnapshots();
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
    if (!engine) {
      this.sendRejected(connectionId, this.roomId, 'ruleset has no match engine');
      return;
    }

    const originalSeat = originalSeatFromWireSeat(player.seat);
    const decoded = gameActionFromWire(this.record.tileCatalog, action);
    const responses = new Map<OriginalSeat, import('@paifu/riichi-core').TileGameAction>([
      [originalSeat, decoded],
    ]);

    const resolved = engine.resolveRound(this.record, responses, this.ruleset);
    if ('error' in resolved) {
      this.sendRejected(connectionId, this.roomId, resolved.error);
      return;
    }

    this.record = {
      ...this.record,
      kyokuLog: [...this.record.kyokuLog, ...resolved],
    };

    let kyoku: KyokuState | null = null;
    try {
      kyoku = engine.project(this.record, this.ruleset);
    } catch {
      this.sendRejected(connectionId, this.roomId, 'replay failed after action');
      return;
    }

    if (kyoku.phase === KyokuTurnPhase.Ended) {
      const ended = engine.endKyoku(this.record, this.ruleset);
      if ('error' in ended) {
        this.sendRejected(connectionId, this.roomId, ended.error);
        return;
      }
      this.record = {
        ...this.record,
        match: ended.match,
        kyokuLog:
          ended.matchContinues && ended.nextKyokuEvents.length > 0
            ? [...ended.handEndEvents, ...ended.nextKyokuEvents]
            : [...this.record.kyokuLog, ...ended.handEndEvents],
      };
      this.gamePhase = ended.matchContinues ? MatchGamePhase.Playing : MatchGamePhase.HandEnd;
    }

    this.bumpRevision();
    this.broadcastSnapshots();
  }

  private startMatch(seed: string): void {
    const engine = this.ruleset.matchEngine;
    if (!engine) return;

    const startingScores = new Map<OriginalSeat, number>();
    for (const original of [
      originalSeatFromWireSeat(0),
      originalSeatFromWireSeat(1),
      originalSeatFromWireSeat(2),
      originalSeatFromWireSeat(3),
    ]) {
      startingScores.set(original, this.ruleset.startingScore);
    }

    const started = engine.startMatch({ seed, startingScores }, this.ruleset);
    this.record = {
      ...started.record,
      kyokuLog: [...started.events],
    };
    this.gamePhase = MatchGamePhase.Playing;
    this.bumpRevision();
    this.broadcastSnapshots();
  }

  private seatBindings(): ({ seat: SeatIndex; playerId: string; displayName: string } | null)[] {
    return this.seats.map((connectionId, index) => {
      if (!connectionId) return null;
      const player = this.players.get(connectionId);
      if (!player || player.seat === null) return null;
      return {
        seat: index as SeatIndex,
        playerId: player.playerId,
        displayName: player.displayName,
      };
    });
  }

  private occupiedSeats(): number {
    return this.seats.filter((connectionId) => connectionId !== null).length;
  }

  private bumpRevision(): void {
    this.revision += 1;
    const roomState = encodeJson({
      type: ServerMessageType.RoomState,
      roomId: this.roomId,
      revision: this.revision,
    });
    for (const player of this.players.values()) {
      if (player.socket.readyState === player.socket.OPEN) {
        player.socket.send(roomState);
      }
    }
  }

  broadcastSnapshots(): void {
    for (const player of this.players.values()) {
      const snapshot =
        this.record && this.ruleset.matchEngine
          ? buildMatchSnapshotFromRecord(
              this.ruleset.id,
              this.revision,
              this.gamePhase,
              this.seatBindings(),
              this.record,
              player.seat,
              this.ruleset,
            )
          : buildMatchSnapshotFromRecord(
              this.ruleset.id,
              this.revision,
              this.gamePhase,
              this.seatBindings(),
              null,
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
