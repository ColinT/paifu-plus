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
} from '@paifu/game-protocol';
import {
  getPlayerDisplayNameFromUserRecord,
  UserRecordNotFoundError,
} from '../auth/get-player-display-name-from-user-record.js';
import type { LobbyRoomManager } from '../lobby/lobby-room-manager.js';

export function attachGameWebSocketHandler(
  webSocket: WebSocket,
  roomManager: LobbyRoomManager,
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
        case ClientMessageType.LeaveRoom:
          handleLeaveRoom(webSocket, roomManager, connectionId, clientMessage.roomId);
          return;
        case ClientMessageType.SetReady: {
          const result = roomManager.setReady(connectionId, clientMessage.roomId, true);
          if (!result.ok) {
            sendRoomActionError(webSocket, result.message);
          }
          return;
        }
        case ClientMessageType.CancelReady: {
          const result = roomManager.setReady(connectionId, clientMessage.roomId, false);
          if (!result.ok) {
            sendRoomActionError(webSocket, result.message);
          }
          return;
        }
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

function sendRoomActionError(webSocket: WebSocket, message: string): void {
  webSocket.send(
    encodeJson({
      type: ServerMessageType.ProtocolError,
      code: ProtocolErrorCode.BadMessage,
      message,
    }),
  );
}

async function getDisplayNameForFirebaseUser(firebaseUser: DecodedIdToken): Promise<string> {
  return getPlayerDisplayNameFromUserRecord(firebaseUser.uid);
}

async function handleCreateRoom(
  webSocket: WebSocket,
  roomManager: LobbyRoomManager,
  connectionId: string,
  clientMessage: CreateRoomClientMessage,
  firebaseUser: DecodedIdToken,
): Promise<void> {
  let displayName: string;
  try {
    displayName = await getDisplayNameForFirebaseUser(firebaseUser);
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

  const result = roomManager.createRoom(
    connectionId,
    clientMessage.roomId,
    clientMessage.rulesetId,
    firebaseUser.uid,
    displayName,
    webSocket,
  );
  if (!result.ok) {
    webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message: result.message,
      }),
    );
  }
}

async function handleJoinRoom(
  webSocket: WebSocket,
  roomManager: LobbyRoomManager,
  connectionId: string,
  clientMessage: JoinRoomClientMessage,
  firebaseUser: DecodedIdToken,
): Promise<void> {
  let displayName: string;
  try {
    displayName = await getDisplayNameForFirebaseUser(firebaseUser);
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

  const result = roomManager.joinRoom(
    connectionId,
    clientMessage.roomId,
    firebaseUser.uid,
    displayName,
    webSocket,
  );
  if (!result.ok) {
    webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message: result.message,
      }),
    );
  }
}

function handleLeaveRoom(
  webSocket: WebSocket,
  roomManager: LobbyRoomManager,
  connectionId: string,
  roomId: string,
): void {
  const result = roomManager.leaveRoom(connectionId, roomId);
  if (!result.ok) {
    sendRoomActionError(webSocket, result.message);
  }
}
