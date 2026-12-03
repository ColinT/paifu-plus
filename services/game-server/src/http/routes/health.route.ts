import type { RequestHandler } from 'express';
import type { GameServerContext } from '../game-server-context.js';

export function createHealthHandler(context: GameServerContext): RequestHandler {
  return (_request, response) => {
    response.status(200).json({
      ok: true,
      service: '@paifu/game-server',
      oauthExchange: Boolean(context.isFirebaseReady && context.oauthExchangeConfiguration),
    });
  };
}
