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
  type ClientMessage,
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

type RoomManagerActionResult =
  { readonly ok: true } | { readonly ok: false; readonly message: string };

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

      if (clientMessage.type === ClientMessageType.Ping) {
        webSocket.send(encodeJson({ type: ServerMessageType.Pong }));
        return;
      }

      if (clientMessage.type === ClientMessageType.Authenticate) {
        handleAuthenticateMessage(
          webSocket,
          clientMessage,
          authenticationState,
          (nextState) => {
            authenticationState = nextState;
          },
          (user) => {
            firebaseUser = user;
          },
        );
        return;
      }

      if (firebaseUser === null) {
        sendProtocolError(webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
        return;
      }

      dispatchAuthenticatedClientMessage(
        webSocket,
        roomManager,
        connectionId,
        clientMessage,
        firebaseUser,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'invalid message';
      sendProtocolError(webSocket, ProtocolErrorCode.BadMessage, message);
    }
  });
}

function handleAuthenticateMessage(
  webSocket: WebSocket,
  clientMessage: AuthenticateClientMessage,
  authenticationState: WebSocketAuthenticationState,
  setAuthenticationState: (nextState: WebSocketAuthenticationState) => void,
  setFirebaseUser: (user: DecodedIdToken) => void,
): void {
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
  setAuthenticationState(WebSocketAuthenticationState.Pending);
  void handleAuthenticate(
    webSocket,
    clientMessage,
    (user) => {
      setAuthenticationState(WebSocketAuthenticationState.Done);
      setFirebaseUser(user);
    },
    () => {
      setAuthenticationState(WebSocketAuthenticationState.None);
    },
  );
}

function dispatchAuthenticatedClientMessage(
  webSocket: WebSocket,
  roomManager: LobbyRoomManager,
  connectionId: string,
  clientMessage: Exclude<
    ClientMessage,
    AuthenticateClientMessage | { readonly type: ClientMessageType.Ping }
  >,
  firebaseUser: DecodedIdToken,
): void {
  switch (clientMessage.type) {
    case ClientMessageType.CreateRoom:
      void handleCreateRoom(webSocket, roomManager, connectionId, clientMessage, firebaseUser);
      return;
    case ClientMessageType.JoinRoom:
      void handleJoinRoom(webSocket, roomManager, connectionId, clientMessage, firebaseUser);
      return;
    case ClientMessageType.LeaveRoom:
      handleLeaveRoom(webSocket, roomManager, connectionId, clientMessage.roomId);
      return;
    case ClientMessageType.SetReady:
      sendRoomManagerActionResult(
        webSocket,
        roomManager.setReady(connectionId, clientMessage.roomId, true),
      );
      return;
    case ClientMessageType.CancelReady:
      sendRoomManagerActionResult(
        webSocket,
        roomManager.setReady(connectionId, clientMessage.roomId, false),
      );
      return;
    case ClientMessageType.AssignCpu:
      sendRoomManagerActionResult(
        webSocket,
        roomManager.assignCpu(connectionId, clientMessage.roomId, clientMessage.seat),
      );
      return;
    case ClientMessageType.UnassignCpu:
      sendRoomManagerActionResult(
        webSocket,
        roomManager.unassignCpu(connectionId, clientMessage.roomId, clientMessage.seat),
      );
      return;
    case ClientMessageType.KickPlayer:
      sendRoomManagerActionResult(
        webSocket,
        roomManager.kickPlayer(connectionId, clientMessage.roomId, clientMessage.seat),
      );
      return;
    case ClientMessageType.StartMatch:
      sendRoomManagerActionResult(
        webSocket,
        roomManager.startMatch(connectionId, clientMessage.roomId),
      );
      return;
    case ClientMessageType.GameAction:
      roomManager.applyGameAction(connectionId, clientMessage.roomId, clientMessage.action);
      return;
    case ClientMessageType.DismissHandEnd:
      roomManager.dismissHandEnd(connectionId, clientMessage.roomId);
      return;
    default: {
      const _exhaustive: never = clientMessage;
      throw new Error(`Unhandled authenticated client message: ${String(_exhaustive)}`);
    }
  }
}

function sendProtocolError(webSocket: WebSocket, code: ProtocolErrorCode, message: string): void {
  webSocket.send(encodeJson({ type: ServerMessageType.ProtocolError, code, message }));
}

function sendRoomActionError(webSocket: WebSocket, message: string): void {
  sendProtocolError(webSocket, ProtocolErrorCode.BadMessage, message);
}

function sendRoomManagerActionResult(webSocket: WebSocket, result: RoomManagerActionResult): void {
  if (!result.ok) {
    sendRoomActionError(webSocket, result.message);
  }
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
  sendRoomManagerActionResult(webSocket, roomManager.leaveRoom(connectionId, roomId));
}
