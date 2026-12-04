import type { RequestHandler } from 'express';
import {
  HttpCorsAllowedHeaders,
  HttpCorsAllowedMethods,
  HttpHeader,
  HttpMethod,
  HttpStatus,
} from '@paifu/http';
import { resolveAllowedCorsOrigin } from '../cors-origin-allowlist.js';

/** CORS for mahjong-web (and other browser clients) calling this API from another origin. */
export function corsForBrowserClient(corsOriginAllowlistCsv: string): RequestHandler {
  return (request, response, next) => {
    const requestOrigin = request.headers.origin?.trim();
    if (requestOrigin) {
      const allowedOrigin = resolveAllowedCorsOrigin(requestOrigin, corsOriginAllowlistCsv);
      if (allowedOrigin) {
        response.setHeader(HttpHeader.AccessControlAllowOrigin, allowedOrigin);
        response.setHeader(HttpHeader.Vary, 'Origin');
      }
    }
    response.setHeader(HttpHeader.AccessControlAllowMethods, HttpCorsAllowedMethods);
    response.setHeader(HttpHeader.AccessControlAllowHeaders, HttpCorsAllowedHeaders);
    if (request.method === HttpMethod.Options) {
      response.sendStatus(HttpStatus.NoContent);
      return;
    }
    next();
  };
}
