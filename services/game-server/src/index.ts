import { createServer } from 'node:http';
import { WebSocketEvent } from '@paifu/http';
import { WebSocketServer } from 'ws';
import { encodeJson, ServerMessageType } from '@paifu/game-protocol';
import { createWebSocketVerifyClient } from './auth/create-websocket-verify-client.js';
import { getFirebaseUserForRequest } from './auth/get-firebase-user-for-request.js';
import { attachGameWebSocketHandler } from './websocket/game-websocket-handler.js';
import { LobbyRoomManager } from './lobby/lobby-room-manager.js';
import { EXCHANGE_OAUTH_SIGN_IN_PATH } from '@paifu/oauth-exchange';
import { createHttpApplication } from './http/create-http-application.js';
import {
  loadGameServerEnvironment,
  toExchangeOAuthSignInConfiguration,
} from './environment/game-server-environment.js';
import { initializeFirebaseAdmin } from './firebase-admin.js';

const gameServerEnvironment = loadGameServerEnvironment();

const isFirebaseReady = initializeFirebaseAdmin({
  serviceAccountJson: gameServerEnvironment.firebaseServiceAccountJson,
  serviceAccountPath: gameServerEnvironment.firebaseServiceAccountPath,
});
const oauthExchangeConfiguration = gameServerEnvironment.oauthExchange
  ? toExchangeOAuthSignInConfiguration(gameServerEnvironment.oauthExchange)
  : null;

const httpApplication = createHttpApplication({
  corsOriginsAllowlist: gameServerEnvironment.authExchangeCorsOrigins,
  isFirebaseReady,
  oauthExchangeConfiguration,
});

const httpServer = createServer(httpApplication);

const webSocketServer = new WebSocketServer({
  server: httpServer,
  verifyClient: createWebSocketVerifyClient({ isFirebaseReady }),
});
const lobbyRoomManager = new LobbyRoomManager();

webSocketServer.on(WebSocketEvent.Connection, (webSocket, request) => {
  const firebaseUser = getFirebaseUserForRequest(request);
  if (!firebaseUser) {
    webSocket.close();
    return;
  }
  webSocket.send(encodeJson({ type: ServerMessageType.Hello, service: '@paifu/game-server' }));
  attachGameWebSocketHandler(webSocket, lobbyRoomManager, firebaseUser);
});

httpServer.listen(gameServerEnvironment.port, () => {
  console.log(
    `@paifu/game-server listening on http://localhost:${gameServerEnvironment.port} (health: /health, oauth: ${EXCHANGE_OAUTH_SIGN_IN_PATH}, REST: /v1/*)`,
  );
});
