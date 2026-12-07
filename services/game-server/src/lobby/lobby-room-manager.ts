import type WebSocket from 'ws';
import { rulesetRegistry } from '@paifu/rulesets';
import { LobbyRoom } from './lobby-room.js';

export class LobbyRoomManager {
  private readonly rooms = new Map<string, LobbyRoom>();
  private readonly connectionRooms = new Map<string, string>();

  createRoom(
    connectionId: string,
    roomId: string,
    rulesetId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): string | null {
    if (this.rooms.has(roomId)) return 'room already exists';
    const ruleset = rulesetRegistry.get(rulesetId);
    if (!ruleset) return `unknown ruleset: ${rulesetId}`;
    const room = new LobbyRoom(roomId, ruleset);
    const error = room.createAsHost(connectionId, playerId, displayName, socket);
    if (error) return error;
    this.rooms.set(roomId, room);
    this.connectionRooms.set(connectionId, roomId);
    return null;
  }

  joinRoom(
    connectionId: string,
    roomId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): string | null {
    const room = this.rooms.get(roomId);
    if (!room) return 'room not found';
    const joinError = room.join(connectionId, playerId, displayName, socket);
    if (joinError) return joinError;
    this.connectionRooms.set(connectionId, roomId);
    return null;
  }

  leaveRoom(connectionId: string, roomId: string): string | null {
    const room = this.rooms.get(roomId);
    if (!room) return 'room not found';
    if (!room.players.has(connectionId)) return 'not in this room';
    const outcome = room.leave(connectionId);
    this.connectionRooms.delete(connectionId);
    if (outcome === 'disbanded') {
      this.disbandRoom(room, 'Host left the room');
      return null;
    }
    if (room.players.size === 0) {
      this.rooms.delete(roomId);
    }
    return null;
  }

  disbandRoomByHost(connectionId: string, roomId: string): string | null {
    const room = this.rooms.get(roomId);
    if (!room) return 'room not found';
    const error = room.disband(connectionId);
    if (error) return error;
    this.disbandRoom(room, 'Host disbanded the room');
    return null;
  }

  setReady(connectionId: string, roomId: string, ready: boolean): string | null {
    const room = this.rooms.get(roomId);
    if (!room) return 'room not found';
    const error = room.setReady(connectionId, ready);
    if (error) {
      room.rejectAction(connectionId, error);
    }
    return error;
  }

  leaveConnection(connectionId: string): void {
    const roomId = this.connectionRooms.get(connectionId);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room) {
      this.connectionRooms.delete(connectionId);
      return;
    }
    const outcome = room.leave(connectionId);
    this.connectionRooms.delete(connectionId);
    if (outcome === 'disbanded') {
      this.disbandRoom(room, 'Host disconnected');
      return;
    }
    if (room.players.size === 0) {
      this.rooms.delete(roomId);
    }
  }

  private disbandRoom(room: LobbyRoom, reason: string): void {
    for (const player of [...room.players.keys()]) {
      this.connectionRooms.delete(player);
    }
    room.notifyDisbanded(reason);
    room.closeAllConnections();
    this.rooms.delete(room.roomId);
  }
}
