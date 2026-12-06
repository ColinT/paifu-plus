import type WebSocket from 'ws';
import { rulesetRegistry } from '@paifu/rulesets';
import { MatchRoom } from './match-room.js';

export class MatchRoomManager {
  private readonly rooms = new Map<string, MatchRoom>();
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
    const room = new MatchRoom(roomId, ruleset);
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

  assignCpu(connectionId: string, roomId: string, seat: number): string | null {
    const room = this.rooms.get(roomId);
    if (!room) return 'room not found';
    return room.assignCpu(connectionId, seat as import('@paifu/riichi-core').SeatIndex);
  }

  leaveConnection(connectionId: string): void {
    const roomId = this.connectionRooms.get(connectionId);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    room?.leave(connectionId);
    this.connectionRooms.delete(connectionId);
    if (room && room.players.size === 0) {
      this.rooms.delete(roomId);
    }
  }

  routeGameAction(
    connectionId: string,
    roomId: string,
    action: Parameters<MatchRoom['applyGameAction']>[1],
  ): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    room.applyGameAction(connectionId, action);
  }
}
