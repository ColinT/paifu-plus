import 'dotenv/config';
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
import { initializeFirebaseAdminFromEnvironment } from './firebase-admin.js';
import { getOAuthExchangeConfiguration } from './oauth-exchange-configuration.js';

const PORT = Number(process.env.PORT ?? 8080);
const corsOrigin = process.env.AUTH_EXCHANGE_CORS_ORIGIN?.trim() ?? 'http://localhost:4200';

const isFirebaseReady = initializeFirebaseAdminFromEnvironment();
const oauthExchangeConfiguration = getOAuthExchangeConfiguration();

const httpApplication = createHttpApplication({
  corsOrigin,
  isFirebaseReady,
  oauthExchangeConfiguration: oauthExchangeConfiguration ?? null,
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

httpServer.listen(PORT, () => {
  console.log(
    `@paifu/game-server listening on http://localhost:${PORT} (health: /health, oauth: ${EXCHANGE_OAUTH_SIGN_IN_PATH}, REST: /v1/*)`,
  );
});
