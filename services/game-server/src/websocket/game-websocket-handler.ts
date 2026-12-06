import { randomUUID } from 'node:crypto';
import type { DecodedIdToken } from 'firebase-admin/auth';
import type WebSocket from 'ws';
import { WebSocketEvent } from '@paifu/http';
import {
  ClientMessageType,
  encodeJson,
  parseClientMessage,
  ProtocolErrorCode,
  ServerMessageType,
  type CreateRoomClientMessage,
  type JoinRoomClientMessage,
  type AssignCpuClientMessage,
} from '@paifu/game-protocol';
import {
  playerDisplayNameFromUserRecord,
  UserRecordNotFoundError,
} from '../auth/player-display-name-from-user-record.js';
import type { MatchRoomManager } from '../match/match-room-manager.js';

export function attachGameWebSocketHandler(
  webSocket: WebSocket,
  roomManager: MatchRoomManager,
  firebaseUser: DecodedIdToken,
): void {
  const connectionId = randomUUID();

  webSocket.on(WebSocketEvent.Message, (data) => {
    try {
      const clientMessage = parseClientMessage(JSON.parse(String(data)));
      switch (clientMessage.type) {
        case ClientMessageType.Ping:
          webSocket.send(encodeJson({ type: ServerMessageType.Pong }));
          return;
        case ClientMessageType.CreateRoom:
          void handleCreateRoom(webSocket, roomManager, connectionId, clientMessage, firebaseUser);
          return;
        case ClientMessageType.JoinRoom:
          void handleJoinRoom(webSocket, roomManager, connectionId, clientMessage, firebaseUser);
          return;
        case ClientMessageType.AssignCpu:
          void handleAssignCpu(webSocket, roomManager, connectionId, clientMessage);
          return;
        case ClientMessageType.GameAction:
          roomManager.routeGameAction(connectionId, clientMessage.roomId, clientMessage.action);
          return;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'invalid message';
      webSocket.send(
        encodeJson({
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

async function resolveDisplayName(firebaseUser: DecodedIdToken): Promise<string> {
  return playerDisplayNameFromUserRecord(firebaseUser.uid);
}

async function handleCreateRoom(
  webSocket: WebSocket,
  roomManager: MatchRoomManager,
  connectionId: string,
  clientMessage: CreateRoomClientMessage,
  firebaseUser: DecodedIdToken,
): Promise<void> {
  let displayName: string;
  try {
    displayName = await resolveDisplayName(firebaseUser);
  } catch (error) {
    const message =
      error instanceof UserRecordNotFoundError
        ? 'User profile not found. Sign in through the app first.'
        : 'Could not load user profile.';
    webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message,
      }),
    );
    return;
  }

  const error = roomManager.createRoom(
    connectionId,
    clientMessage.roomId,
    clientMessage.rulesetId,
    firebaseUser.uid,
    displayName,
    webSocket,
  );
  if (error) {
    webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message: error,
      }),
    );
  }
}

async function handleJoinRoom(
  webSocket: WebSocket,
  roomManager: MatchRoomManager,
  connectionId: string,
  clientMessage: JoinRoomClientMessage,
  firebaseUser: DecodedIdToken,
): Promise<void> {
  let displayName: string;
  try {
    displayName = await resolveDisplayName(firebaseUser);
  } catch (error) {
    const message =
      error instanceof UserRecordNotFoundError
        ? 'User profile not found. Sign in through the app first.'
        : 'Could not load user profile.';
    webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message,
      }),
    );
    return;
  }

  const error = roomManager.joinRoom(
    connectionId,
    clientMessage.roomId,
    firebaseUser.uid,
    displayName,
    webSocket,
  );
  if (error) {
    webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message: error,
      }),
    );
  }
}

function handleAssignCpu(
  webSocket: WebSocket,
  roomManager: MatchRoomManager,
  connectionId: string,
  clientMessage: AssignCpuClientMessage,
): void {
  const error = roomManager.assignCpu(connectionId, clientMessage.roomId, clientMessage.seat);
  if (error) {
    webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.BadMessage,
        message: error,
      }),
    );
  }
}
