import type WebSocket from 'ws';
import {
  getEncodedWire,
  ServerMessageType,
  KyokuTurnPhase,
  MatchGamePhase,
} from '@paifu/game-protocol';
import {
  advanceDrawPhase,
  applyPlayerAction,
  bindPlayerIds,
  buildMatchSnapshot,
  createInitialKyoku,
  type KyokuState,
  type RiichiRulesetPolicy,
  type SeatIndex,
} from '@paifu/riichi-core';
import { toMatchSnapshotWire } from './wire-snapshot.js';
import { toPlayerAction } from './wire-action.js';
import type { GameActionWire } from '@paifu/game-protocol';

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
  kyoku: KyokuState | null = null;
  gamePhase: MatchGamePhase = MatchGamePhase.Waiting;
  round = 0;
  honba = 0;
  riichiSticks = 0;
  scores: [number, number, number, number];

  constructor(
    readonly roomId: string,
    readonly ruleset: RiichiRulesetPolicy,
  ) {
    this.scores = [
      ruleset.startingScore,
      ruleset.startingScore,
      ruleset.startingScore,
      ruleset.startingScore,
    ];
  }

  join(
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): string | null {
    if (this.players.has(connectionId)) return null;
    const openSeat = this.seats.findIndex((s) => s === null);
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

  applyGameAction(connectionId: string, action: GameActionWire): void {
    const player = this.players.get(connectionId);
    if (!player || player.seat === null) {
      this.sendRejected(connectionId, this.roomId, 'not seated in this room');
      return;
    }
    if (!this.kyoku || this.gamePhase !== MatchGamePhase.Playing) {
      this.sendRejected(connectionId, this.roomId, 'no active hand');
      return;
    }

    let state = this.kyoku;
    if (state.phase === KyokuTurnPhase.Draw) {
      state = advanceDrawPhase(state, this.ruleset);
      this.kyoku = state;
      if (state.phase === KyokuTurnPhase.ExhaustiveDraw) {
        this.bumpRevision();
        this.broadcastSnapshots();
        return;
      }
    }

    const result = applyPlayerAction(state, player.seat, toPlayerAction(action), this.ruleset);
    if (result.error) {
      this.sendRejected(connectionId, this.roomId, result.error);
      return;
    }
    this.kyoku = result.state;
    if (this.kyoku.phase === KyokuTurnPhase.Draw && this.kyoku.turnSeat !== null) {
      this.kyoku = advanceDrawPhase(this.kyoku, this.ruleset);
    }
    if (this.kyoku.phase === KyokuTurnPhase.Ended) {
      this.gamePhase = MatchGamePhase.HandEnd;
      for (let seatIndex = 0; seatIndex < 4; seatIndex++) {
        this.scores[seatIndex as SeatIndex] = this.kyoku.players[seatIndex as SeatIndex].score;
      }
    }
    this.bumpRevision();
    this.broadcastSnapshots();
  }

  private startMatch(seed: string): void {
    this.gamePhase = MatchGamePhase.Playing;
    const context = {
      ruleset: this.ruleset,
      scores: this.scores,
      round: this.round,
      honba: this.honba,
      riichiSticks: this.riichiSticks,
      seed,
    };
    let kyoku = createInitialKyoku(context);
    kyoku = bindPlayerIds(kyoku, this.seatBindings());
    this.kyoku = kyoku;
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
    const roomState = getEncodedWire({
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
      const snapshot = buildMatchSnapshot(
        this.ruleset.id,
        this.revision,
        this.gamePhase,
        this.seatBindings(),
        this.kyoku,
        player.seat,
        this.ruleset,
      );
      const wire = toMatchSnapshotWire(snapshot);
      const msg = getEncodedWire({
        type: ServerMessageType.MatchSnapshot,
        roomId: this.roomId,
        snapshot: wire,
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
      getEncodedWire({
        type: ServerMessageType.ActionRejected,
        roomId,
        reason,
      }),
    );
  }
}
