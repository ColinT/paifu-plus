import { randomUUID } from 'node:crypto';
import type { DecodedIdToken } from 'firebase-admin/auth';
import type WebSocket from 'ws';
import {
  GameActionClientMessage,
  getClientMessage,
  JoinRoomClientMessage,
  PingClientMessage,
  PongServerMessage,
  ProtocolErrorCode,
  ProtocolErrorServerMessage,
} from '@paifu/game-protocol';
import type { MatchRoomManager } from '../match/match-room-manager.js';

export function attachGameWebSocketHandler(
  webSocket: WebSocket,
  roomManager: MatchRoomManager,
  firebaseUser: DecodedIdToken,
): void {
  const connectionId = randomUUID();

  webSocket.on('message', (data) => {
    try {
      const clientMessage = getClientMessage(JSON.parse(String(data)));
      if (clientMessage instanceof PingClientMessage) {
        webSocket.send(new PongServerMessage().getEncoded());
        return;
      }
      if (clientMessage instanceof JoinRoomClientMessage) {
        handleJoinRoom(webSocket, roomManager, connectionId, clientMessage, firebaseUser);
        return;
      }
      if (clientMessage instanceof GameActionClientMessage) {
        roomManager.routeGameAction(connectionId, clientMessage.roomId, clientMessage.action);
        return;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'invalid message';
      webSocket.send(
        new ProtocolErrorServerMessage(ProtocolErrorCode.BadMessage, message).getEncoded(),
      );
    }
  });

  webSocket.on('close', () => {
    roomManager.leaveConnection(connectionId);
  });
}

function handleJoinRoom(
  webSocket: WebSocket,
  roomManager: MatchRoomManager,
  connectionId: string,
  clientMessage: JoinRoomClientMessage,
  firebaseUser: DecodedIdToken,
): void {
  const playerId = firebaseUser.uid;
  const displayName =
    clientMessage.displayName?.trim() ||
    (typeof firebaseUser.name === 'string' ? firebaseUser.name.trim() : '') ||
    `Player ${playerId.slice(-4)}`;

  const error = roomManager.joinRoom(
    connectionId,
    clientMessage.roomId,
    clientMessage.rulesetId,
    playerId,
    displayName,
    webSocket,
  );
  if (error) {
    webSocket.send(
      new ProtocolErrorServerMessage(ProtocolErrorCode.JoinFailed, error).getEncoded(),
    );
  }
}
