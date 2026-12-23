import { randomUUID } from 'node:crypto';
import type { DecodedIdToken } from 'firebase-admin/auth';
import type WebSocket from 'ws';
import { WebSocketEvent } from '@paifu/http';
import { parseClientMessage, ProtocolErrorCode } from '@paifu/game-protocol';
import type { LobbyRoomManager } from '../lobby/lobby-room-manager.js';
import { dispatchGameClientMessage } from './dispatch-game-client-message.js';
import type { GameClientMessageHandlerContext } from './game-client-message-handler-context.js';
import { sendProtocolError } from './send-protocol-error.js';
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
      const context: GameClientMessageHandlerContext = {
        webSocket,
        roomManager,
        connectionId,
        firebaseUser,
        authenticationState,
        setAuthenticationState: (nextState) => {
          authenticationState = nextState;
        },
        setFirebaseUser: (user) => {
          firebaseUser = user;
        },
      };
      dispatchGameClientMessage(context, clientMessage);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'invalid message';
      sendProtocolError(webSocket, ProtocolErrorCode.BadMessage, message);
    }
  });
}
