import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { HttpApiErrorCode, HttpStatus } from '@paifu/http';
import { setFirebaseUserForRequest } from '../../auth/get-firebase-user-for-request.js';
import {
  FirebaseAuthUnavailableError,
  verifyFirebaseIdToken,
} from '../../auth/verify-firebase-id-token.js';
import { GameServerEnvironmentVariable } from '../../environment/game-server-environment.js';

/**
 * Requires `Authorization: Bearer <Firebase ID token>`.
 * Stores the verified user for this request (see `getFirebaseUserForExpressRequest`). Use on authenticated v1 routes only.
 */
export const requireFirebaseIdToken: RequestHandler = async function requireFirebaseIdToken(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    response.status(HttpStatus.Unauthorized).json({
      error: HttpApiErrorCode.Unauthenticated,
      message: 'Missing or invalid Authorization header. Expected Bearer <Firebase ID token>.',
    });
    return;
  }

  try {
    const idToken = authorization.slice('Bearer '.length);
    setFirebaseUserForRequest(request, await verifyFirebaseIdToken(idToken));
    next();
  } catch (error) {
    if (error instanceof FirebaseAuthUnavailableError) {
      response.status(HttpStatus.ServiceUnavailable).json({
        error: HttpApiErrorCode.FailedPrecondition,
        message: `Firebase Admin is not configured. Set ${GameServerEnvironmentVariable.FirebaseServiceAccountPath}.`,
      });
      return;
    }
    response.status(HttpStatus.Unauthorized).json({
      error: HttpApiErrorCode.Unauthenticated,
      message: 'Firebase ID token verification failed.',
    });
  }
};
