import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { HelloServerMessage } from '@paifu/game-protocol';
import { attachGameWebSocketHandler } from './websocket/game-websocket-handler.js';
import { MatchRoomManager } from './match/match-room-manager.js';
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

const webSocketServer = new WebSocketServer({ server: httpServer });
const matchRoomManager = new MatchRoomManager();

webSocketServer.on('connection', (webSocket) => {
  const hello = new HelloServerMessage('@paifu/game-server');
  webSocket.send(hello.getEncoded());
  attachGameWebSocketHandler(webSocket, matchRoomManager, { isFirebaseReady });
});

httpServer.listen(gameServerEnvironment.port, () => {
  console.log(
    `@paifu/game-server listening on http://localhost:${gameServerEnvironment.port} (health: /health, oauth: ${EXCHANGE_OAUTH_SIGN_IN_PATH}, REST: /v1/*)`,
  );
});
