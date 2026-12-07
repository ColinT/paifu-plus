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
  ): string | undefined {
    if (this.rooms.has(roomId)) return 'room already exists';
    const ruleset = rulesetRegistry.get(rulesetId);
    if (!ruleset) return `unknown ruleset: ${rulesetId}`;
    const room = new LobbyRoom(roomId, ruleset);
    const error = room.createAsHost(connectionId, playerId, displayName, socket);
    if (error) return error;
    this.rooms.set(roomId, room);
    this.connectionRooms.set(connectionId, roomId);
    return undefined;
  }

  joinRoom(
    connectionId: string,
    roomId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): string | undefined {
    const room = this.rooms.get(roomId);
    if (!room) return 'room not found';
    const joinError = room.join(connectionId, playerId, displayName, socket);
    if (joinError) return joinError;
    this.connectionRooms.set(connectionId, roomId);
    return undefined;
  }

  leaveRoom(connectionId: string, roomId: string): string | undefined {
    const room = this.rooms.get(roomId);
    if (!room) return 'room not found';
    if (!room.players.has(connectionId)) return 'not in this room';
    const outcome = room.leave(connectionId);
    this.connectionRooms.delete(connectionId);
    if (outcome === 'empty') {
      this.rooms.delete(roomId);
    }
    return undefined;
  }

  setReady(connectionId: string, roomId: string, ready: boolean): string | undefined {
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
    if (outcome === 'empty') {
      this.rooms.delete(roomId);
    }
  }
}
