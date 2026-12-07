/** Shared HTTP constants for game-server and oauth-exchange (and future REST handlers). JSON error bodies use `HttpApiErrorCode` on the `error` field. */

export const HttpMethod = {
  Connect: 'CONNECT',
  Delete: 'DELETE',
  Get: 'GET',
  Head: 'HEAD',
  Options: 'OPTIONS',
  Patch: 'PATCH',
  Post: 'POST',
  Put: 'PUT',
  Trace: 'TRACE',
} as const;

export type HttpMethodValue = (typeof HttpMethod)[keyof typeof HttpMethod];

export const HttpHeader = {
  AccessControlAllowHeaders: 'Access-Control-Allow-Headers',
  AccessControlAllowMethods: 'Access-Control-Allow-Methods',
  AccessControlAllowOrigin: 'Access-Control-Allow-Origin',
  Authorization: 'Authorization',
  ContentType: 'Content-Type',
  Vary: 'Vary',
} as const;

export const HttpContentType = {
  Json: 'application/json',
  JsonUtf8: 'application/json; charset=utf-8',
} as const;

export const HttpStatus = {
  Ok: 200,
  Created: 201,
  NoContent: 204,
  BadRequest: 400,
  Unauthorized: 401,
  Forbidden: 403,
  NotFound: 404,
  MethodNotAllowed: 405,
  Conflict: 409,
  UnprocessableEntity: 422,
  InternalServerError: 500,
  NotImplemented: 501,
  ServiceUnavailable: 503,
} as const;

export const HttpCorsAllowedMethods = [
  HttpMethod.Delete,
  HttpMethod.Get,
  HttpMethod.Options,
  HttpMethod.Patch,
  HttpMethod.Post,
].join(', ');

export const HttpCorsAllowedHeaders = [HttpHeader.Authorization, HttpHeader.ContentType].join(', ');

/** Methods used for OAuth sign-in exchange from the browser. */
export const HttpOAuthExchangeAllowedMethods = [HttpMethod.Options, HttpMethod.Post].join(', ');

export const HttpOAuthExchangeAllowedHeaders = HttpHeader.ContentType;

/** Event names for browser `WebSocket` and Node `ws` sockets / `WebSocketServer`. */
export const WebSocketEvent = {
  Close: 'close',
  Connection: 'connection',
  Error: 'error',
  Message: 'message',
  Open: 'open',
} as const;
