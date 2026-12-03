import type { RequestHandler } from 'express';
import {
  HttpCorsAllowedHeaders,
  HttpCorsAllowedMethods,
  HttpHeader,
  HttpMethod,
  HttpStatus,
} from '@paifu/http';

/** CORS for mahjong-web (and other browser clients) calling this API from another origin. */
export function corsForBrowserClient(allowedOrigin: string): RequestHandler {
  return (request, response, next) => {
    response.setHeader(HttpHeader.AccessControlAllowOrigin, allowedOrigin);
    response.setHeader(HttpHeader.AccessControlAllowMethods, HttpCorsAllowedMethods);
    response.setHeader(HttpHeader.AccessControlAllowHeaders, HttpCorsAllowedHeaders);
    if (request.method === HttpMethod.Options) {
      response.sendStatus(HttpStatus.NoContent);
      return;
    }
    next();
  };
}
