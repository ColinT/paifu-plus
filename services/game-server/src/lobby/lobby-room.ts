import type WebSocket from 'ws';
import {
  encodeJson,
  ServerMessageType,
  type RoomSeatState,
  type RoomStateServerMessage,
} from '@paifu/game-protocol';
import type { LobbyRuleset } from '@paifu/rulesets';
import {
  leaveLobbyOk,
  lobbyRoomFail,
  lobbyRoomOk,
  type LeaveLobbyResult,
  type LobbyRoomResult,
} from './lobby-room-result.js';

export interface RoomPlayer {
  readonly connectionId: string;
  readonly playerId: string;
  readonly displayName: string;
  readonly socket: WebSocket;
  readonly seat: number;
  ready: boolean;
}

type SlotOccupant = {
  connectionId: string;
  playerId: string;
  displayName: string;
  ready: boolean;
};

export class LobbyRoom {
  revision = 0;
  readonly players = new Map<string, RoomPlayer>();
  private readonly slots: (SlotOccupant | undefined)[];

  constructor(
    readonly roomId: string,
    readonly ruleset: LobbyRuleset,
  ) {
    this.slots = Array.from({ length: ruleset.seatCount }, () => undefined);
  }

  createAsHost(
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): LobbyRoomResult {
    if (this.slots[0] !== undefined) {
      return lobbyRoomFail('room already initialized');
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
      return lobbyRoomFail('already in room');
    }
    const openSeat = this.slots.findIndex((slot) => slot === undefined);
    if (openSeat < 0) {
      return lobbyRoomFail('room is full');
    }
    return this.seatHuman(openSeat, connectionId, playerId, displayName, socket);
  }

  leave(connectionId: string): LeaveLobbyResult {
    const player = this.players.get(connectionId);
    if (!player) {
      return lobbyRoomFail('not in room');
    }
    this.slots[player.seat] = undefined;
    this.players.delete(connectionId);
    if (this.players.size === 0) {
      return leaveLobbyOk(true);
    }
    this.bumpRevision();
    this.broadcastRoomState();
    return leaveLobbyOk(false);
  }

  setReady(connectionId: string, ready: boolean): LobbyRoomResult {
    const player = this.players.get(connectionId);
    if (!player) {
      return lobbyRoomFail('not seated');
    }
    player.ready = ready;
    const slot = this.slots[player.seat];
    if (!slot) {
      throw new Error('invariant: seated player missing slot occupant');
    }
    this.slots[player.seat] = { ...slot, ready };
    this.bumpRevision();
    this.broadcastRoomState();
    return lobbyRoomOk();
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

  private seatHuman(
    seat: number,
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): LobbyRoomResult {
    this.slots[seat] = { connectionId, playerId, displayName, ready: false };
    this.players.set(connectionId, {
      connectionId,
      playerId,
      displayName,
      socket,
      seat,
      ready: false,
    });
    this.bumpRevision();
    this.broadcastRoomState();
    return lobbyRoomOk();
  }

  private seatSnapshots(): readonly { occupied: boolean; ready: boolean }[] {
    return this.slots.map((slot) =>
      slot ? { occupied: true, ready: slot.ready } : { occupied: false, ready: false },
    );
  }

  private bumpRevision(): void {
    this.revision += 1;
  }

  private roomStatePayload(viewerConnectionId: string): RoomStateServerMessage {
    const viewer = this.players.get(viewerConnectionId);
    if (!viewer) {
      throw new Error('room state broadcast for unknown connection');
    }
    const seats: RoomSeatState[] = this.slots.map((slot) =>
      slot
        ? {
            occupied: true,
            playerId: slot.playerId,
            displayName: slot.displayName,
            ready: slot.ready,
          }
        : { occupied: false, ready: false },
    );
    return {
      type: ServerMessageType.RoomState as const,
      roomId: this.roomId,
      revision: this.revision,
      rulesetId: this.ruleset.id,
      seatCount: this.ruleset.seatCount,
      seats,
      hostSeat: 0,
      selfSeat: viewer.seat,
      canStart: this.ruleset.canStart(this.seatSnapshots()),
    };
  }

  private broadcastRoomState(): void {
    for (const player of this.players.values()) {
      const msg = encodeJson(this.roomStatePayload(player.connectionId));
      if (player.socket.readyState === player.socket.OPEN) {
        player.socket.send(msg);
      }
    }
  }
}
