import type { DecodedIdToken } from 'firebase-admin/auth';
import {
  ClientMessageType,
  encodeJson,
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
import type { GameClientMessageHandlerContext } from './game-client-message-handler-context.js';
import { sendProtocolError, sendRoomActionError } from './send-protocol-error.js';
import { WebSocketAuthenticationState } from './web-socket-authentication-state.js';

type RoomManagerActionResult =
  { readonly ok: true } | { readonly ok: false; readonly message: string };

type HandlerInvocation = {
  readonly context: GameClientMessageHandlerContext;
  readonly clientMessage: ClientMessage;
};

function sendRoomManagerActionResult(
  webSocket: GameClientMessageHandlerContext['webSocket'],
  result: RoomManagerActionResult,
): void {
  if (!result.ok) {
    sendRoomActionError(webSocket, result.message);
  }
}

function getFirebaseUserForHandler(context: GameClientMessageHandlerContext): DecodedIdToken {
  const firebaseUser = context.firebaseUser;
  if (firebaseUser === null) {
    throw new Error('authenticated client message handler requires firebase user');
  }
  return firebaseUser;
}

export function handlePingClientMessage({ context }: HandlerInvocation): void {
  context.webSocket.send(encodeJson({ type: ServerMessageType.Pong }));
}

export function handleAuthenticateClientMessage({
  context,
  clientMessage,
}: HandlerInvocation): void {
  if (clientMessage.type !== ClientMessageType.Authenticate) {
    return;
  }
  if (context.authenticationState !== WebSocketAuthenticationState.None) {
    sendProtocolError(
      context.webSocket,
      ProtocolErrorCode.BadMessage,
      context.authenticationState === WebSocketAuthenticationState.Done
        ? 'Already authenticated'
        : 'Authentication in progress',
    );
    return;
  }
  context.setAuthenticationState(WebSocketAuthenticationState.Pending);
  void completeAuthenticateClientMessage(context, clientMessage);
}

async function completeAuthenticateClientMessage(
  context: GameClientMessageHandlerContext,
  clientMessage: AuthenticateClientMessage,
): Promise<void> {
  try {
    const user = await verifyFirebaseIdToken(clientMessage.idToken);
    context.setAuthenticationState(WebSocketAuthenticationState.Done);
    context.setFirebaseUser(user);
    context.webSocket.send(encodeJson({ type: ServerMessageType.Authenticated }));
  } catch {
    context.setAuthenticationState(WebSocketAuthenticationState.None);
    sendProtocolError(
      context.webSocket,
      ProtocolErrorCode.Unauthenticated,
      'Invalid or expired ID token',
    );
  }
}

export function handleCreateRoomClientMessage({ context, clientMessage }: HandlerInvocation): void {
  if (clientMessage.type !== ClientMessageType.CreateRoom) {
    return;
  }
  void completeCreateRoomClientMessage(context, clientMessage, getFirebaseUserForHandler(context));
}

export function handleJoinRoomClientMessage({ context, clientMessage }: HandlerInvocation): void {
  if (clientMessage.type !== ClientMessageType.JoinRoom) {
    return;
  }
  void completeJoinRoomClientMessage(context, clientMessage, getFirebaseUserForHandler(context));
}

export function handleLeaveRoomClientMessage({ context, clientMessage }: HandlerInvocation): void {
  if (clientMessage.type !== ClientMessageType.LeaveRoom) {
    return;
  }
  sendRoomManagerActionResult(
    context.webSocket,
    context.roomManager.leaveRoom(context.connectionId, clientMessage.roomId),
  );
}

export function handleSetReadyClientMessage({ context, clientMessage }: HandlerInvocation): void {
  if (clientMessage.type !== ClientMessageType.SetReady) {
    return;
  }
  sendRoomManagerActionResult(
    context.webSocket,
    context.roomManager.setReady(context.connectionId, clientMessage.roomId, true),
  );
}

export function handleCancelReadyClientMessage({
  context,
  clientMessage,
}: HandlerInvocation): void {
  if (clientMessage.type !== ClientMessageType.CancelReady) {
    return;
  }
  sendRoomManagerActionResult(
    context.webSocket,
    context.roomManager.setReady(context.connectionId, clientMessage.roomId, false),
  );
}

export function handleAssignCpuClientMessage({ context, clientMessage }: HandlerInvocation): void {
  if (clientMessage.type !== ClientMessageType.AssignCpu) {
    return;
  }
  sendRoomManagerActionResult(
    context.webSocket,
    context.roomManager.assignCpu(context.connectionId, clientMessage.roomId, clientMessage.seat),
  );
}

export function handleUnassignCpuClientMessage({
  context,
  clientMessage,
}: HandlerInvocation): void {
  if (clientMessage.type !== ClientMessageType.UnassignCpu) {
    return;
  }
  sendRoomManagerActionResult(
    context.webSocket,
    context.roomManager.unassignCpu(context.connectionId, clientMessage.roomId, clientMessage.seat),
  );
}

export function handleKickPlayerClientMessage({ context, clientMessage }: HandlerInvocation): void {
  if (clientMessage.type !== ClientMessageType.KickPlayer) {
    return;
  }
  sendRoomManagerActionResult(
    context.webSocket,
    context.roomManager.kickPlayer(context.connectionId, clientMessage.roomId, clientMessage.seat),
  );
}

export function handleStartMatchClientMessage({ context, clientMessage }: HandlerInvocation): void {
  if (clientMessage.type !== ClientMessageType.StartMatch) {
    return;
  }
  sendRoomManagerActionResult(
    context.webSocket,
    context.roomManager.startMatch(context.connectionId, clientMessage.roomId),
  );
}

export function handleGameActionClientMessage({ context, clientMessage }: HandlerInvocation): void {
  if (clientMessage.type !== ClientMessageType.GameAction) {
    return;
  }
  context.roomManager.applyGameAction(
    context.connectionId,
    clientMessage.roomId,
    clientMessage.action,
  );
}

export function handleDismissHandEndClientMessage({
  context,
  clientMessage,
}: HandlerInvocation): void {
  if (clientMessage.type !== ClientMessageType.DismissHandEnd) {
    return;
  }
  context.roomManager.dismissHandEnd(context.connectionId, clientMessage.roomId);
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

async function completeCreateRoomClientMessage(
  context: GameClientMessageHandlerContext,
  clientMessage: CreateRoomClientMessage,
  firebaseUser: DecodedIdToken,
): Promise<void> {
  let displayName: string;
  try {
    displayName = await getDisplayNameForFirebaseUser(firebaseUser);
  } catch (error) {
    context.webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message: getJoinProfileErrorMessage(error),
      }),
    );
    return;
  }

  const result = context.roomManager.createRoom(
    context.connectionId,
    clientMessage.rulesetId,
    firebaseUser.uid,
    displayName,
    context.webSocket,
  );
  if (!result.ok) {
    context.webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message: result.message,
      }),
    );
  }
}

async function completeJoinRoomClientMessage(
  context: GameClientMessageHandlerContext,
  clientMessage: JoinRoomClientMessage,
  firebaseUser: DecodedIdToken,
): Promise<void> {
  let displayName: string;
  try {
    displayName = await getDisplayNameForFirebaseUser(firebaseUser);
  } catch (error) {
    context.webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message: getJoinProfileErrorMessage(error),
      }),
    );
    return;
  }

  const result = context.roomManager.joinRoom(
    context.connectionId,
    clientMessage.roomId,
    firebaseUser.uid,
    displayName,
    context.webSocket,
  );
  if (!result.ok) {
    context.webSocket.send(
      encodeJson({
        type: ServerMessageType.ProtocolError,
        code: ProtocolErrorCode.JoinFailed,
        message: result.message,
      }),
    );
  }
}
