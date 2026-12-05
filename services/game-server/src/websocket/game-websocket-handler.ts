import { randomUUID } from 'node:crypto';
import type { DecodedIdToken } from 'firebase-admin/auth';
import type WebSocket from 'ws';
import { WebSocketEvent } from '@paifu/http';
import {
  ClientMessageType,
  getEncodedWire,
  parseClientMessageWire,
  ProtocolErrorCode,
  ServerMessageType,
  type JoinRoomClientMessageWire,
} from '@paifu/game-protocol';
import { displayNameFromFirebaseUser } from '../auth/display-name-from-firebase-user.js';
import type { MatchRoomManager } from '../match/match-room-manager.js';

export function attachGameWebSocketHandler(
  webSocket: WebSocket,
  roomManager: MatchRoomManager,
  firebaseUser: DecodedIdToken,
): void {
  const connectionId = randomUUID();

  webSocket.on(WebSocketEvent.Message, (data) => {
    try {
      const clientMessage = parseClientMessageWire(JSON.parse(String(data)));
      switch (clientMessage.type) {
        case ClientMessageType.Ping:
          webSocket.send(getEncodedWire({ type: ServerMessageType.Pong }));
          return;
        case ClientMessageType.JoinRoom:
          handleJoinRoom(webSocket, roomManager, connectionId, clientMessage, firebaseUser);
          return;
        case ClientMessageType.GameAction:
          roomManager.routeGameAction(connectionId, clientMessage.roomId, clientMessage.action);
          return;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'invalid message';
      webSocket.send(
        getEncodedWire({
          type: ServerMessageType.ProtocolError,
          code: ProtocolErrorCode.BadMessage,
          message,
        }),
      );
    }
  });

  webSocket.on(WebSocketEvent.Close, () => {
    roomManager.leaveConnection(connectionId);
  });
}

function handleJoinRoom(
  webSocket: WebSocket,
  roomManager: MatchRoomManager,
  connectionId: string,
  clientMessage: JoinRoomClientMessageWire,
  firebaseUser: DecodedIdToken,
): void {
  const playerId = firebaseUser.uid;
  const displayName = displayNameFromFirebaseUser(firebaseUser);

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
      getEncodedWire({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message: error,
      }),
    );
  }
}
