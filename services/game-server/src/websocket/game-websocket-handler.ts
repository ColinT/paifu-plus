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
  playerDisplayNameFromUserRecord,
  UserRecordNotFoundError,
} from '../auth/player-display-name-from-user-record.js';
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
        case ClientMessageType.DisbandRoom: {
          const error = roomManager.disbandRoomByHost(connectionId, clientMessage.roomId);
          if (error) {
            sendRoomActionError(webSocket, error);
          }
          return;
        }
        case ClientMessageType.SetReady: {
          const error = roomManager.setReady(connectionId, clientMessage.roomId, true);
          if (error) {
            sendRoomActionError(webSocket, error);
          }
          return;
        }
        case ClientMessageType.CancelReady: {
          const error = roomManager.setReady(connectionId, clientMessage.roomId, false);
          if (error) {
            sendRoomActionError(webSocket, error);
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

async function resolveDisplayName(firebaseUser: DecodedIdToken): Promise<string> {
  return playerDisplayNameFromUserRecord(firebaseUser.uid);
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
  roomManager: LobbyRoomManager,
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

function handleLeaveRoom(
  webSocket: WebSocket,
  roomManager: LobbyRoomManager,
  connectionId: string,
  roomId: string,
): void {
  const error = roomManager.leaveRoom(connectionId, roomId);
  if (error) {
    sendRoomActionError(webSocket, error);
  }
}
