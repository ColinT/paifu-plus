import type WebSocket from 'ws';
import { rulesetRegistry } from '@paifu/rulesets';
import { MatchRoom } from './match-room.js';

export class MatchRoomManager {
  private readonly rooms = new Map<string, MatchRoom>();
  private readonly connectionRooms = new Map<string, string>();

  getOrCreateRoom(roomId: string, rulesetId: string): { room: MatchRoom } | { error: string } {
    const existing = this.rooms.get(roomId);
    if (existing) return { room: existing };

    const ruleset = rulesetRegistry.get(rulesetId);
    if (!ruleset) return { error: `unknown ruleset: ${rulesetId}` };

    const room = new MatchRoom(roomId, ruleset);
    this.rooms.set(roomId, room);
    return { room };
  }

  joinRoom(
    connectionId: string,
    roomId: string,
    rulesetId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): string | null {
    const created = this.getOrCreateRoom(roomId, rulesetId);
    if ('error' in created) return created.error;
    const room = created.room;
    const joinError = room.join(connectionId, playerId, displayName, socket);
    if (joinError) return joinError;
    this.connectionRooms.set(connectionId, roomId);
    return null;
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
