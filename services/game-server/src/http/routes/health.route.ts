import type { RequestHandler } from 'express';
import { HttpStatus } from '@paifu/http';
import type { GameServerContext } from '../game-server-context.js';

export function createHealthHandler(context: GameServerContext): RequestHandler {
  return (_request, response) => {
    response.status(HttpStatus.Ok).json({
      ok: true,
      service: '@paifu/game-server',
      oauthExchange: Boolean(context.isFirebaseReady && context.oauthExchangeConfiguration),
    });
  };
}
