import type { RequestHandler } from 'express';
import { HttpStatus } from '@paifu/http';
import { GameServerEnvironmentVariable } from '../../environment/game-server-environment.js';
import { getFirebaseAuth } from '../../firebase-admin.js';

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

  const auth = getFirebaseAuth();
  if (!auth) {
    response.status(HttpStatus.ServiceUnavailable).json({
      error: 'failed-precondition',
      message: `Firebase Admin is not configured. Set ${GameServerEnvironmentVariable.FirebaseServiceAccountPath}.`,
    });
    return;
  }

  try {
    const idToken = authorization.slice('Bearer '.length).trim();
    request.firebaseUser = await auth.verifyIdToken(idToken);
    next();
  } catch {
    response.status(HttpStatus.Unauthorized).json({
      error: 'unauthenticated',
      message: 'Firebase ID token verification failed.',
    });
  }
};
