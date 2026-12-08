import type { Request, Response } from 'express';
import { Router } from 'express';
import { HttpApiErrorCode, HttpStatus } from '@paifu/http';
import {
  EXCHANGE_OAUTH_SIGN_IN_PATH,
  handleExchangeOAuthSignInHttpRequest,
} from '@paifu/oauth-exchange';
import { GameServerEnvironmentVariable } from '../../../environment/game-server-environment.js';
import type { GameServerContext } from '../../game-server-context.js';

const OAUTH_EXCHANGE_SUFFIX = EXCHANGE_OAUTH_SIGN_IN_PATH.replace(/^\/v1/, '');

/**
 * Browser-facing v1 routes (no Firebase ID token).
 * Keep body parsing off this router — OAuth uses `getJsonBody` on the raw stream.
 */
export function createPublicV1Router(context: GameServerContext): Router {
  const router = Router();

  function oauthExchangeHandler(request: Request, response: Response): void {
    if (!context.isFirebaseReady || !context.oauthExchangeConfiguration) {
      response.status(HttpStatus.ServiceUnavailable).json({
        error: HttpApiErrorCode.FailedPrecondition,
        message: `OAuth exchange is not configured. Set ${GameServerEnvironmentVariable.FirebaseServiceAccountPath}, ${GameServerEnvironmentVariable.TwitchOauthClientId}, ${GameServerEnvironmentVariable.TwitchOauthClientSecret}, ${GameServerEnvironmentVariable.OauthRedirectUriAllowlist}, and ${GameServerEnvironmentVariable.TwitchOauthUserAllowlist}.`,
      });
      return;
    }
    void handleExchangeOAuthSignInHttpRequest(
      request,
      response,
      context.oauthExchangeConfiguration,
    ).catch((error: unknown) => {
      if (!response.headersSent) {
        const message = error instanceof Error ? error.message : 'OAuth token exchange failed.';
        response.status(HttpStatus.InternalServerError).json({
          error: HttpApiErrorCode.Internal,
          message,
        });
      }
    });
  }

  router.post(OAUTH_EXCHANGE_SUFFIX, oauthExchangeHandler);

  return router;
}
