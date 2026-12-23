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
  type AuthenticateClientMessage,
  type CreateRoomClientMessage,
  type JoinRoomClientMessage,
} from '@paifu/game-protocol';
import { UserRecordNotFoundError, UserRecordStore } from '@paifu/oauth-exchange';
import {
  FirebaseAuthUnavailableError,
  verifyFirebaseIdToken,
} from '../auth/verify-firebase-id-token.js';
import type { LobbyRoomManager } from '../lobby/lobby-room-manager.js';
import { WebSocketAuthenticationState } from './web-socket-authentication-state.js';

export function attachGameWebSocketHandler(
  webSocket: WebSocket,
  roomManager: LobbyRoomManager,
): void {
  const connectionId = randomUUID();
  let firebaseUser: DecodedIdToken | null = null;
  let authenticationState = WebSocketAuthenticationState.None;

  webSocket.on(WebSocketEvent.Message, (data) => {
    try {
      const clientMessage = parseClientMessage(JSON.parse(String(data)));
      switch (clientMessage.type) {
        case ClientMessageType.Authenticate:
          if (authenticationState !== WebSocketAuthenticationState.None) {
            sendProtocolError(
              webSocket,
              ProtocolErrorCode.BadMessage,
              authenticationState === WebSocketAuthenticationState.Done
                ? 'Already authenticated'
                : 'Authentication in progress',
            );
            return;
          }
          authenticationState = WebSocketAuthenticationState.Pending;
          void handleAuthenticate(
            webSocket,
            clientMessage,
            (user) => {
              authenticationState = WebSocketAuthenticationState.Done;
              firebaseUser = user;
            },
            () => {
              if (authenticationState === WebSocketAuthenticationState.Pending) {
                authenticationState = WebSocketAuthenticationState.None;
              }
            },
          );
          return;
        case ClientMessageType.Ping:
          webSocket.send(encodeJson({ type: ServerMessageType.Pong }));
          return;
        case ClientMessageType.CreateRoom:
          if (!firebaseUser) {
            sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
            return;
          }
          void handleCreateRoom(webSocket, roomManager, connectionId, clientMessage, firebaseUser);
          return;
        case ClientMessageType.JoinRoom:
          if (!firebaseUser) {
            sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
            return;
          }
          void handleJoinRoom(webSocket, roomManager, connectionId, clientMessage, firebaseUser);
          return;
        case ClientMessageType.LeaveRoom:
          if (!firebaseUser) {
            sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
            return;
          }
          handleLeaveRoom(webSocket, roomManager, connectionId, clientMessage.roomId);
          return;
        case ClientMessageType.SetReady: {
          if (!firebaseUser) {
            sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
            return;
          }
          const setReadyResult = roomManager.setReady(connectionId, clientMessage.roomId, true);
          if (!setReadyResult.ok) {
            sendRoomActionError(webSocket, setReadyResult.message);
          }
          return;
        }
        case ClientMessageType.CancelReady: {
          if (!firebaseUser) {
            sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
            return;
          }
          const cancelReadyResult = roomManager.setReady(connectionId, clientMessage.roomId, false);
          if (!cancelReadyResult.ok) {
            sendRoomActionError(webSocket, cancelReadyResult.message);
          }
          return;
        }
        case ClientMessageType.AssignCpu: {
          if (!firebaseUser) {
            sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
            return;
          }
          const assignCpuResult = roomManager.assignCpu(
            connectionId,
            clientMessage.roomId,
            clientMessage.seat,
          );
          if (!assignCpuResult.ok) {
            sendRoomActionError(webSocket, assignCpuResult.message);
          }
          return;
        }
        case ClientMessageType.UnassignCpu: {
          if (!firebaseUser) {
            sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
            return;
          }
          const unassignCpuResult = roomManager.unassignCpu(
            connectionId,
            clientMessage.roomId,
            clientMessage.seat,
          );
          if (!unassignCpuResult.ok) {
            sendRoomActionError(webSocket, unassignCpuResult.message);
          }
          return;
        }
        case ClientMessageType.KickPlayer: {
          if (!firebaseUser) {
            sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
            return;
          }
          const kickResult = roomManager.kickPlayer(
            connectionId,
            clientMessage.roomId,
            clientMessage.seat,
          );
          if (!kickResult.ok) {
            sendRoomActionError(webSocket, kickResult.message);
          }
          return;
        }
        case ClientMessageType.StartMatch: {
          if (!firebaseUser) {
            sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
            return;
          }
          const startResult = roomManager.startMatch(connectionId, clientMessage.roomId);
          if (!startResult.ok) {
            sendRoomActionError(webSocket, startResult.message);
          }
          return;
        }
        case ClientMessageType.GameAction: {
          if (!firebaseUser) {
            sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
            return;
          }
          roomManager.applyGameAction(connectionId, clientMessage.roomId, clientMessage.action);
          return;
        }
        case ClientMessageType.DismissHandEnd: {
          if (!firebaseUser) {
            sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
            return;
          }
          roomManager.dismissHandEnd(connectionId, clientMessage.roomId);
          return;
        }
        default: {
          const _exhaustive: never = clientMessage;
          throw new Error(`Unhandled client message: ${String(_exhaustive)}`);
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'invalid message';
      sendProtocolError(webSocket, ProtocolErrorCode.BadMessage, message);
    }
  });
}

function sendProtocolError(webSocket: WebSocket, code: ProtocolErrorCode, message: string): void {
  webSocket.send(encodeJson({ type: ServerMessageType.ProtocolError, code, message }));
}

function sendRoomActionError(webSocket: WebSocket, message: string): void {
  sendProtocolError(webSocket, ProtocolErrorCode.BadMessage, message);
}

async function handleAuthenticate(
  webSocket: WebSocket,
  clientMessage: AuthenticateClientMessage,
  onSuccess: (user: DecodedIdToken) => void,
  onFailure: () => void,
): Promise<void> {
  try {
    const user = await verifyFirebaseIdToken(clientMessage.idToken);
    onSuccess(user);
    webSocket.send(encodeJson({ type: ServerMessageType.Authenticated }));
  } catch {
    onFailure();
    sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Invalid or expired ID token');
  }
}

function getJoinProfileErrorMessage(error: unknown): string {
  if (error instanceof UserRecordNotFoundError) {
    return 'User profile not found. Sign in through the app first.';
  }
  if (error instanceof FirebaseAuthUnavailableError) {
    return 'Firebase Admin is not configured on the game server.';
  }
  return 'Could not load user profile.';
}

async function getDisplayNameForFirebaseUser(firebaseUser: DecodedIdToken): Promise<string> {
  const userRecord = await UserRecordStore.getInstance().get(firebaseUser.uid);
  return userRecord.displayName;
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
    webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message: getJoinProfileErrorMessage(error),
      }),
    );
    return;
  }

  const result = roomManager.createRoom(
    connectionId,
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
    webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message: getJoinProfileErrorMessage(error),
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
