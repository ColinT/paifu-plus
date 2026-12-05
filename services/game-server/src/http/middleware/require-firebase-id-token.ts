import type { RequestHandler } from 'express';
import { HttpStatus } from '@paifu/http';
import {
  FirebaseAuthUnavailableError,
  verifyFirebaseIdToken,
} from '../../auth/verify-firebase-id-token.js';
import { GameServerEnvironmentVariable } from '../../environment/game-server-environment.js';

/**
 * Requires `Authorization: Bearer <Firebase ID token>`.
 * Sets `request.firebaseUser` on success. Use on authenticated v1 routes only.
 */
export const requireFirebaseIdToken: RequestHandler = async (request, response, next) => {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    response.status(HttpStatus.Unauthorized).json({
      error: 'unauthenticated',
      message: 'Missing or invalid Authorization header. Expected Bearer <Firebase ID token>.',
    });
    return;
  }

  try {
    const idToken = authorization.slice('Bearer '.length).trim();
    request.firebaseUser = await verifyFirebaseIdToken(idToken);
    next();
  } catch (error) {
    if (error instanceof FirebaseAuthUnavailableError) {
      response.status(HttpStatus.ServiceUnavailable).json({
        error: 'failed-precondition',
        message: `Firebase Admin is not configured. Set ${GameServerEnvironmentVariable.FirebaseServiceAccountPath}.`,
      });
      return;
    }
    response.status(HttpStatus.Unauthorized).json({
      error: 'unauthenticated',
      message: 'Firebase ID token verification failed.',
    });
  }
};
