import type { IncomingMessage, ServerResponse } from 'node:http';
import { AuthenticationProviderId } from './authentication-provider-id';
import {
  exchangeOAuthSignIn,
  ExchangeOAuthSignInError,
  type ExchangeOAuthSignInConfiguration,
  type ExchangeOAuthSignInRequest,
} from './exchange-oauth-sign-in';
import { readJsonBody } from './read-json-body';

export const EXCHANGE_OAUTH_SIGN_IN_PATH = '/v1/exchange-oauth-sign-in';

export function setOAuthExchangeCorsHeaders(response: ServerResponse, origin: string): void {
  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(response: ServerResponse, statusCode: number, body: unknown): void {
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

export async function handleExchangeOAuthSignInHttpRequest(
  request: IncomingMessage,
  response: ServerResponse,
  configuration: ExchangeOAuthSignInConfiguration,
): Promise<void> {
  if (request.method === 'OPTIONS') {
    response.statusCode = 204;
    response.end();
    return;
  }

  if (request.method !== 'POST') {
    sendJson(response, 405, { error: 'method-not-allowed', message: 'Method not allowed' });
    return;
  }

  try {
    const body = (await readJsonBody(request)) as Partial<ExchangeOAuthSignInRequest>;
    const result = await exchangeOAuthSignIn(
      {
        provider: body.provider as AuthenticationProviderId,
        authorizationCode: body.authorizationCode ?? '',
        redirectUri: body.redirectUri ?? '',
      },
      configuration,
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
}
