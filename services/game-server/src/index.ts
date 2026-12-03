import 'dotenv/config';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { WebSocketServer } from 'ws';
import {
  HelloServerMessage,
  PingClientMessage,
  PongServerMessage,
  getClientMessage,
} from '@paifu/game-protocol';
import {
  EXCHANGE_OAUTH_SIGN_IN_PATH,
  handleExchangeOAuthSignInHttpRequest,
  setOAuthExchangeCorsHeaders,
} from '@paifu/oauth-exchange';
import { initializeFirebaseAdminFromEnvironment } from './firebase-admin.js';
import { getOAuthExchangeConfiguration } from './oauth-exchange-configuration.js';

const PORT = Number(process.env.PORT ?? 8080);
const corsOrigin = process.env.AUTH_EXCHANGE_CORS_ORIGIN?.trim() ?? 'http://localhost:4200';

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
}

const isFirebaseReady = initializeFirebaseAdminFromEnvironment();
const oauthExchangeConfiguration = getOAuthExchangeConfiguration();

const httpServer = createServer((request: IncomingMessage, response: ServerResponse) => {
  const requestUrl = request.url?.split('?')[0];

  if (requestUrl === '/health') {
    sendJson(response, 200, {
      ok: true,
      service: '@paifu/game-server',
      oauthExchange: Boolean(isFirebaseReady && oauthExchangeConfiguration),
    });
    return;
  }

  if (requestUrl === EXCHANGE_OAUTH_SIGN_IN_PATH) {
    setOAuthExchangeCorsHeaders(response, corsOrigin);
    if (!isFirebaseReady || !oauthExchangeConfiguration) {
      sendJson(response, 503, {
        error: 'failed-precondition',
        message:
          'OAuth exchange is not configured. Set FIREBASE_SERVICE_ACCOUNT_PATH, GOOGLE_OAUTH_CLIENT_ID, and GOOGLE_OAUTH_CLIENT_SECRET.',
      });
      return;
    }
    void handleExchangeOAuthSignInHttpRequest(request, response, oauthExchangeConfiguration);
    return;
  }

  response.writeHead(404);
  response.end();
});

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
    `@paifu/game-server listening on http://localhost:${PORT} (health: /health, oauth: ${EXCHANGE_OAUTH_SIGN_IN_PATH})`,
  );
});
