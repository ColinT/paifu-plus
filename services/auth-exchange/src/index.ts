import 'dotenv/config';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';
import {
  AuthenticationProviderId,
  DEFAULT_OAUTH_REDIRECT_URI_ALLOWLIST,
  exchangeOAuthSignIn,
  ExchangeOAuthSignInError,
  type ExchangeOAuthSignInRequest,
} from '@paifu/oauth-exchange';

const EXCHANGE_PATH = '/v1/exchange-oauth-sign-in';

function initializeFirebaseAdmin(): void {
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();
  if (!serviceAccountPath) {
    throw new Error(
      'Set FIREBASE_SERVICE_ACCOUNT_PATH in services/auth-exchange/.env to your red-dragons service account JSON file.',
    );
  }
  const serviceAccount = JSON.parse(
    readFileSync(serviceAccountPath, 'utf8'),
  ) as admin.ServiceAccount;
  if (admin.apps.length === 0) {
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  }
}

function getConfiguration() {
  return {
    googleOauthClientId: process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() ?? '',
    googleOauthClientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim() ?? '',
    oauthRedirectUriAllowlist:
      process.env.OAUTH_REDIRECT_URI_ALLOWLIST?.trim() ?? DEFAULT_OAUTH_REDIRECT_URI_ALLOWLIST,
  };
}

function setCorsHeaders(response: import('node:http').ServerResponse, origin: string): void {
  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

async function readJsonBody(request: import('node:http').IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  if (chunks.length === 0) {
    return {};
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
}

function sendJson(
  response: import('node:http').ServerResponse,
  statusCode: number,
  body: unknown,
): void {
  response.statusCode = statusCode;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(body));
}

function toHttpStatus(code: ExchangeOAuthSignInError['code']): number {
  switch (code) {
    case 'invalid-argument':
      return 400;
    case 'failed-precondition':
      return 503;
    default:
      return 500;
  }
}

initializeFirebaseAdmin();

const port = Number(process.env.AUTH_EXCHANGE_PORT ?? '8791');
const corsOrigin = process.env.AUTH_EXCHANGE_CORS_ORIGIN?.trim() ?? 'http://localhost:4200';

createServer((request, response) => {
  if (!request.url) {
    sendJson(response, 404, { error: 'Not found' });
    return;
  }

  const url = new URL(request.url, `http://${request.headers.host ?? 'localhost'}`);
  if (url.pathname !== EXCHANGE_PATH) {
    sendJson(response, 404, { error: 'Not found' });
    return;
  }

  setCorsHeaders(response, corsOrigin);

  if (request.method === 'OPTIONS') {
    response.statusCode = 204;
    response.end();
    return;
  }

  if (request.method !== 'POST') {
    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }

  void (async () => {
    try {
      const body = (await readJsonBody(request)) as Partial<ExchangeOAuthSignInRequest>;
      const result = await exchangeOAuthSignIn(
        {
          provider: body.provider as AuthenticationProviderId,
          authorizationCode: body.authorizationCode ?? '',
          redirectUri: body.redirectUri ?? '',
        },
        getConfiguration(),
      );
      sendJson(response, 200, result);
    } catch (caughtError: unknown) {
      if (caughtError instanceof ExchangeOAuthSignInError) {
        sendJson(response, toHttpStatus(caughtError.code), {
          error: caughtError.code,
          message: caughtError.message,
        });
        return;
      }
      const message =
        caughtError instanceof Error ? caughtError.message : 'OAuth token exchange failed.';
      sendJson(response, 500, { error: 'internal', message });
    }
  })();
}).listen(port, () => {
  console.log(`Auth exchange listening on http://127.0.0.1:${port}${EXCHANGE_PATH}`);
});
