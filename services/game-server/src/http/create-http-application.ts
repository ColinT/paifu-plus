import express from 'express';
import { HttpApiErrorCode, HttpStatus } from '@paifu/http';
import type { GameServerContext } from './game-server-context.js';
import { corsForBrowserClient } from './middleware/cors-for-browser-client.js';
import { errorHandler } from './middleware/error-handler.js';
import { createHealthHandler } from './routes/health.route.js';
import { createAuthenticatedV1Router } from './routes/v1/authenticated.routes.js';
import { createPublicV1Router } from './routes/v1/public.routes.js';

export function createHttpApplication(context: GameServerContext): express.Application {
  const app = express();

  app.disable('x-powered-by');

  app.get('/health', createHealthHandler(context));

  const v1Router = express.Router();
  v1Router.use(corsForBrowserClient(context.corsOriginsAllowlist));
  v1Router.use(createPublicV1Router(context));

  v1Router.use(createAuthenticatedV1Router());

  app.use('/v1', v1Router);

  function notFoundHandler(_request: express.Request, response: express.Response): void {
    response.status(HttpStatus.NotFound).json({
      error: HttpApiErrorCode.NotFound,
      message: 'Not found',
    });
  }

  app.use(notFoundHandler);

  app.use(errorHandler);

  return app;
}
