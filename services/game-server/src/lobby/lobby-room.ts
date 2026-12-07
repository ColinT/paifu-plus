import type WebSocket from 'ws';
import {
  encodeJson,
  ServerMessageType,
  type RoomSeatState,
  type RoomStateServerMessage,
} from '@paifu/game-protocol';
import type { LobbyRuleset } from '@paifu/rulesets';

export interface RoomPlayer {
  readonly connectionId: string;
  readonly playerId: string;
  readonly displayName: string;
  readonly socket: WebSocket;
  seat: number | null;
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
  private readonly slots: (SlotOccupant | null)[];
  hostConnectionId: string | null = null;

  constructor(
    readonly roomId: string,
    readonly ruleset: LobbyRuleset,
  ) {
    this.slots = Array.from({ length: ruleset.seatCount }, () => null);
  }

  createAsHost(
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): string | null {
    if (this.hostConnectionId !== null) return 'room already initialized';
    this.hostConnectionId = connectionId;
    return this.seatHuman(0, connectionId, playerId, displayName, socket);
  }

  join(
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): string | null {
    if (this.players.has(connectionId)) return 'already in room';
    const openSeat = this.slots.findIndex((slot) => slot === null);
    if (openSeat < 0) return 'room is full';
    return this.seatHuman(openSeat, connectionId, playerId, displayName, socket);
  }

  leave(connectionId: string): 'disbanded' | 'updated' | 'absent' {
    const player = this.players.get(connectionId);
    if (!player) return 'absent';
    if (player.seat !== null) {
      this.slots[player.seat] = null;
    }
    this.players.delete(connectionId);
    const wasHost = this.hostConnectionId === connectionId;
    if (wasHost) {
      this.hostConnectionId = null;
      return 'disbanded';
    }
    this.bumpRevision();
    this.broadcastRoomState();
    return 'updated';
  }

  disband(requesterConnectionId: string): string | null {
    if (this.hostConnectionId !== requesterConnectionId) {
      return 'only the host may disband the room';
    }
    return null;
  }

  setReady(connectionId: string, ready: boolean): string | null {
    const player = this.players.get(connectionId);
    if (!player || player.seat === null) return 'not seated';
    player.ready = ready;
    const slot = this.slots[player.seat];
    if (slot) {
      this.slots[player.seat] = { ...slot, ready };
    }
    this.bumpRevision();
    this.broadcastRoomState();
    return null;
  }

  notifyDisbanded(reason: string): void {
    const message = encodeJson({
      type: ServerMessageType.RoomDisbanded,
      roomId: this.roomId,
      reason,
    });
    for (const player of this.players.values()) {
      if (player.socket.readyState === player.socket.OPEN) {
        player.socket.send(message);
      }
    }
  }

  closeAllConnections(): void {
    for (const player of this.players.values()) {
      player.socket.close();
    }
    this.players.clear();
    for (let index = 0; index < this.slots.length; index += 1) {
      this.slots[index] = null;
    }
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
  ): string | null {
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
    return null;
  }

  private seatSnapshots(): readonly { occupied: boolean; ready: boolean }[] {
    return this.slots.map((slot) =>
      slot ? { occupied: true, ready: slot.ready } : { occupied: false, ready: false },
    );
  }

  private bumpRevision(): void {
    this.revision += 1;
  }

  private roomStatePayload(viewerConnectionId: string | null): RoomStateServerMessage {
    const viewer = viewerConnectionId ? this.players.get(viewerConnectionId) : null;
    const seats: RoomSeatState[] = this.slots.map((slot) =>
      slot
        ? {
            occupied: true,
            playerId: slot.playerId,
            displayName: slot.displayName,
            ready: slot.ready,
          }
        : { occupied: false, playerId: null, displayName: null, ready: false },
    );
    return {
      type: ServerMessageType.RoomState as const,
      roomId: this.roomId,
      revision: this.revision,
      rulesetId: this.ruleset.id,
      seatCount: this.ruleset.seatCount,
      seats,
      hostSeat: 0,
      selfSeat: viewer?.seat ?? null,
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
