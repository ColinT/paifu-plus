import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  HttpContentType,
  HttpHeader,
  HttpMethod,
  HttpOAuthExchangeAllowedHeaders,
  HttpOAuthExchangeAllowedMethods,
  HttpStatus,
} from '@paifu/http';
import {
  ExchangeOAuthSignInRequestPayload,
  type ExchangeOAuthSignInRequest,
} from './exchange-oauth-sign-in-request-payload.js';
import {
  exchangeOAuthSignIn,
  type ExchangeOAuthSignInConfiguration,
} from './exchange-oauth-sign-in.js';
import {
  ExchangeOAuthSignInError,
  ExchangeOAuthSignInErrorCode,
} from './exchange-oauth-sign-in-error.js';
import { readJsonBody } from './read-json-body.js';

export const EXCHANGE_OAUTH_SIGN_IN_PATH = '/v1/exchange-oauth-sign-in';

export function setOAuthExchangeCorsHeaders(response: ServerResponse, origin: string): void {
  response.setHeader(HttpHeader.AccessControlAllowOrigin, origin);
  response.setHeader(HttpHeader.AccessControlAllowMethods, HttpOAuthExchangeAllowedMethods);
  response.setHeader(HttpHeader.AccessControlAllowHeaders, HttpOAuthExchangeAllowedHeaders);
}

function sendJson(response: ServerResponse, statusCode: number, body: unknown): void {
  response.statusCode = statusCode;
  response.setHeader(HttpHeader.ContentType, HttpContentType.JsonUtf8);
  response.end(JSON.stringify(body));
}

function toHttpStatus(code: ExchangeOAuthSignInErrorCode): number {
  switch (code) {
    case ExchangeOAuthSignInErrorCode.InvalidArgument:
      return HttpStatus.BadRequest;
    case ExchangeOAuthSignInErrorCode.PermissionDenied:
      return HttpStatus.Forbidden;
    case ExchangeOAuthSignInErrorCode.Conflict:
      return HttpStatus.Conflict;
    case ExchangeOAuthSignInErrorCode.FailedPrecondition:
      return HttpStatus.ServiceUnavailable;
    case ExchangeOAuthSignInErrorCode.Internal:
      return HttpStatus.InternalServerError;
    default:
      return HttpStatus.InternalServerError;
  }
}

export async function handleExchangeOAuthSignInHttpRequest(
  request: IncomingMessage,
  response: ServerResponse,
  configuration: ExchangeOAuthSignInConfiguration,
): Promise<void> {
  if (request.method === HttpMethod.Options) {
    response.statusCode = HttpStatus.NoContent;
    response.end();
    return;
  }

  if (request.method !== HttpMethod.Post) {
    sendJson(response, HttpStatus.MethodNotAllowed, {
      error: 'method-not-allowed',
      message: 'Method not allowed',
    });
    return;
  }

  try {
    const rawBody = await readJsonBody(request);
    let signInRequest: ExchangeOAuthSignInRequest;
    try {
      signInRequest = ExchangeOAuthSignInRequestPayload.parse(rawBody);
    } catch (parseError: unknown) {
      const message =
        parseError instanceof Error
          ? parseError.message
          : 'Exchange OAuth sign-in body is invalid.';
      throw new ExchangeOAuthSignInError(ExchangeOAuthSignInErrorCode.InvalidArgument, message);
    }
    const result = await exchangeOAuthSignIn(signInRequest, configuration);
    sendJson(response, HttpStatus.Ok, result);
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
    sendJson(response, HttpStatus.InternalServerError, { error: 'internal', message });
  }
}
