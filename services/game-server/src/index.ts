import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import {
  HelloServerMessage,
  PingClientMessage,
  PongServerMessage,
  getClientMessage,
} from '@paifu/game-protocol';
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
  corsOriginAllowlist: gameServerEnvironment.authExchangeCorsOriginAllowlist,
  isFirebaseReady,
  oauthExchangeConfiguration,
});

const httpServer = createServer(httpApplication);

const webSocketServer = new WebSocketServer({ server: httpServer });

webSocketServer.on('connection', (webSocket) => {
  const hello = new HelloServerMessage('@paifu/game-server');
  webSocket.send(hello.getEncoded());
  webSocket.on('message', (data) => {
    try {
      const clientMessage = getClientMessage(JSON.parse(String(data)));
      if (clientMessage instanceof PingClientMessage) {
        webSocket.send(new PongServerMessage().getEncoded());
      }
    } catch {
      // ignore malformed frames in skeleton
    }
  });
});

httpServer.listen(gameServerEnvironment.port, () => {
  console.log(
    `@paifu/game-server listening on http://localhost:${gameServerEnvironment.port} (health: /health, oauth: ${EXCHANGE_OAUTH_SIGN_IN_PATH}, REST: /v1/*)`,
  );
});
