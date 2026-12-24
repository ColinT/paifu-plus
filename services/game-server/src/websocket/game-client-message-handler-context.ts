import type { DecodedIdToken } from 'firebase-admin/auth';
import type WebSocket from 'ws';
import type { LobbyRoomManager } from '../lobby/lobby-room-manager.js';
import type { WebSocketAuthenticationState } from './web-socket-authentication-state.js';

export type GameClientMessageHandlerContext = {
  readonly webSocket: WebSocket;
  readonly roomManager: LobbyRoomManager;
  readonly connectionId: string;
  readonly firebaseUser: DecodedIdToken | null;
  readonly authenticationState: WebSocketAuthenticationState;
  setAuthenticationState: (nextState: WebSocketAuthenticationState) => void;
  setFirebaseUser: (firebaseUser: DecodedIdToken) => void;
};
