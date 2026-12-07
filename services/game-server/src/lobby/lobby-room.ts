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
  ): string | undefined {
    if (this.slots[0] !== undefined) return 'room already initialized';
    return this.seatHuman(0, connectionId, playerId, displayName, socket);
  }

  join(
    connectionId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): string | undefined {
    if (this.players.has(connectionId)) return 'already in room';
    const openSeat = this.slots.findIndex((slot) => slot === undefined);
    if (openSeat < 0) return 'room is full';
    return this.seatHuman(openSeat, connectionId, playerId, displayName, socket);
  }

  /** @returns whether any human connections remain in the room */
  leave(connectionId: string): 'updated' | 'empty' | 'absent' {
    const player = this.players.get(connectionId);
    if (!player) return 'absent';
    this.slots[player.seat] = undefined;
    this.players.delete(connectionId);
    if (this.players.size === 0) {
      return 'empty';
    }
    this.bumpRevision();
    this.broadcastRoomState();
    return 'updated';
  }

  setReady(connectionId: string, ready: boolean): string | undefined {
    const player = this.players.get(connectionId);
    if (!player) return 'not seated';
    player.ready = ready;
    const slot = this.slots[player.seat];
    if (!slot) {
      throw new Error('invariant: seated player missing slot occupant');
    }
    this.slots[player.seat] = { ...slot, ready };
    this.bumpRevision();
    this.broadcastRoomState();
    return undefined;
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
  ): string | undefined {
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
    return undefined;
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
