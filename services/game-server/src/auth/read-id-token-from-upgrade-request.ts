import type { IncomingMessage } from 'node:http';
import { HttpHeader } from '@paifu/http';

/** Query param for browser WebSockets (cannot set `Authorization` on the upgrade request). */
export const GAME_SERVER_WEBSOCKET_ACCESS_TOKEN_QUERY = 'access_token';

/**
 * Firebase ID token from the HTTP upgrade request: `Authorization: Bearer` first, then
 * `?access_token=` on the WebSocket URL.
 */
export function readIdTokenFromUpgradeRequest(request: IncomingMessage): string | null {
  const authorization = request.headers[HttpHeader.Authorization.toLowerCase()];
  const authorizationValue = Array.isArray(authorization) ? authorization[0] : authorization;
  if (typeof authorizationValue === 'string' && authorizationValue.startsWith('Bearer ')) {
    const bearer = authorizationValue.slice('Bearer '.length);
    if (bearer.length > 0) return bearer;
  }

  const requestUrl = request.url;
  if (!requestUrl) return null;
  const queryToken = new URL(requestUrl, 'http://game-server.invalid').searchParams.get(
    GAME_SERVER_WEBSOCKET_ACCESS_TOKEN_QUERY,
  );
  return queryToken === null || queryToken === '' ? null : queryToken;
}
