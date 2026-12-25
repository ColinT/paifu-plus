import type WebSocket from 'ws';
import type { GameAction } from '@paifu/game-protocol';
import { getRulesetService } from '@paifu/rulesets';
import {
  createLobbyRoomFail,
  type KickPlayerResult,
  type LeaveLobbyResult,
  type LobbyRoomResult,
} from './lobby-room-result.js';
import { createRandomLobbyRoomId } from './create-random-lobby-room-id.js';
import { LobbyRoom } from './lobby-room.js';

const MAX_ROOM_ID_ALLOCATION_ATTEMPTS = 64;

export class LobbyRoomManager {
  private readonly rooms = new Map<string, LobbyRoom>();
  private readonly connectionRooms = new Map<string, string>();

  createRoom(
    connectionId: string,
    rulesetId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): LobbyRoomResult {
    const ruleset = getRulesetService().getRuleset(rulesetId);
    if (!ruleset) {
      return createLobbyRoomFail(`unknown ruleset: ${rulesetId}`);
    }
    let roomId: string | undefined;
    for (let attempt = 0; attempt < MAX_ROOM_ID_ALLOCATION_ATTEMPTS; attempt += 1) {
      const candidateRoomId = createRandomLobbyRoomId();
      if (!this.rooms.has(candidateRoomId)) {
        roomId = candidateRoomId;
        break;
      }
    }
    if (roomId === undefined) {
      return createLobbyRoomFail('could not allocate a room id');
    }
    const room = new LobbyRoom(roomId, ruleset);
    const result = room.createAsHost(connectionId, playerId, displayName, socket);
    if (!result.ok) {
      return result;
    }
    this.rooms.set(roomId, room);
    this.connectionRooms.set(connectionId, roomId);
    return result;
  }

  joinRoom(
    connectionId: string,
    roomId: string,
    playerId: string,
    displayName: string,
    socket: WebSocket,
  ): LobbyRoomResult {
    const room = this.rooms.get(roomId);
    if (!room) {
      return createLobbyRoomFail('room not found');
    }
    for (const seatedPlayer of room.players.values()) {
      if (seatedPlayer.playerId === playerId && seatedPlayer.connectionId !== connectionId) {
        const reconnectResult = room.reconnectHuman(
          seatedPlayer.connectionId,
          connectionId,
          socket,
        );
        if (!reconnectResult.ok) {
          return reconnectResult;
        }
        this.connectionRooms.delete(seatedPlayer.connectionId);
        this.connectionRooms.set(connectionId, roomId);
        return reconnectResult;
      }
    }
    const result = room.join(connectionId, playerId, displayName, socket);
    if (!result.ok) {
      return result;
    }
    this.connectionRooms.set(connectionId, roomId);
    return result;
  }

  leaveRoom(connectionId: string, roomId: string): LeaveLobbyResult {
    const room = this.rooms.get(roomId);
    if (!room) {
      return createLobbyRoomFail('room not found');
    }
    const result = room.leave(connectionId);
    if (!result.ok) {
      return result;
    }
    this.connectionRooms.delete(connectionId);
    if (result.isRoomEmpty) {
      this.rooms.delete(roomId);
    }
    return result;
  }

  setReady(connectionId: string, roomId: string, isReady: boolean): LobbyRoomResult {
    const room = this.getRoom(roomId);
    if (!room) {
      return createLobbyRoomFail('room not found');
    }
    const result = room.setReady(connectionId, isReady);
    if (!result.ok) {
      room.rejectAction(connectionId, result.message);
    }
    return result;
  }

  assignCpu(connectionId: string, roomId: string, seat: number): LobbyRoomResult {
    const room = this.getRoom(roomId);
    if (!room) {
      return createLobbyRoomFail('room not found');
    }
    const result = room.assignCpu(connectionId, seat);
    if (!result.ok) {
      room.rejectAction(connectionId, result.message);
    }
    return result;
  }

  unassignCpu(connectionId: string, roomId: string, seat: number): LobbyRoomResult {
    const room = this.getRoom(roomId);
    if (!room) {
      return createLobbyRoomFail('room not found');
    }
    const result = room.unassignCpu(connectionId, seat);
    if (!result.ok) {
      room.rejectAction(connectionId, result.message);
    }
    return result;
  }

  kickPlayer(connectionId: string, roomId: string, seat: number): KickPlayerResult {
    const room = this.getRoom(roomId);
    if (!room) {
      return createLobbyRoomFail('room not found');
    }
    const result = room.kickPlayer(connectionId, seat);
    if (!result.ok) {
      room.rejectAction(connectionId, result.message);
      return result;
    }
    this.connectionRooms.delete(result.kickedConnectionId);
    return result;
  }

  startMatch(connectionId: string, roomId: string): LobbyRoomResult {
    const room = this.getRoom(roomId);
    if (!room) {
      return createLobbyRoomFail('room not found');
    }
    const result = room.startMatch(connectionId);
    if (!result.ok) {
      room.rejectAction(connectionId, result.message);
    }
    return result;
  }

  applyGameAction(connectionId: string, roomId: string, action: GameAction): void {
    const room = this.getRoom(roomId);
    if (!room) {
      return;
    }
    room.applyGameAction(connectionId, action);
  }

  dismissHandEnd(connectionId: string, roomId: string): void {
    const room = this.getRoom(roomId);
    if (!room) {
      return;
    }
    room.dismissHandEnd(connectionId);
  }

  leaveConnection(connectionId: string): void {
    const roomId = this.connectionRooms.get(connectionId);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room) {
      this.connectionRooms.delete(connectionId);
      return;
    }
    const result = room.leave(connectionId);
    this.connectionRooms.delete(connectionId);
    if (result.ok && result.isRoomEmpty) {
      this.rooms.delete(roomId);
    }
  }

  private getRoom(roomId: string): LobbyRoom | undefined {
    return this.rooms.get(roomId);
  }
}
