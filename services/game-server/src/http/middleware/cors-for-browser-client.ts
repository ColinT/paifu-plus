import type { NextFunction, Request, RequestHandler, Response } from 'express';
import {
  HttpCorsAllowedHeaders,
  HttpCorsAllowedMethods,
  HttpHeader,
  HttpMethod,
  HttpStatus,
} from '@paifu/http';
import { isCorsOriginAllowlisted } from '../cors-origin-allowlist.js';

/** CORS for mahjong-web (and other browser clients) calling this API from another origin. */
export function corsForBrowserClient(corsOriginAllowlistCsv: string): RequestHandler {
  return function corsForBrowserClientMiddleware(
    request: Request,
    response: Response,
    next: NextFunction,
  ): void {
    const requestOrigin = request.headers.origin?.trim();
    if (requestOrigin && isCorsOriginAllowlisted(requestOrigin, corsOriginAllowlistCsv)) {
      response.setHeader(HttpHeader.AccessControlAllowOrigin, requestOrigin);
      response.setHeader(HttpHeader.Vary, 'Origin');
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
