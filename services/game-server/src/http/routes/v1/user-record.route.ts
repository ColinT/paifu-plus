import type { RequestHandler } from 'express';
import { HttpStatus } from '@paifu/http';
import { UserRecordNotFoundError } from '@paifu/oauth-exchange';
import { getFirebaseUserForExpressRequest } from '../../../auth/get-firebase-user-for-request.js';
import { FirebaseAuthUnavailableError } from '../../../auth/verify-firebase-id-token.js';
import { GameServerEnvironmentVariable } from '../../../environment/game-server-environment.js';
import { getUserRecordStore } from '../../../get-user-record-store.js';

export function createUserRecordHandler(): RequestHandler {
  return async (request, response) => {
    const firebaseUser = getFirebaseUserForExpressRequest(request);
    if (!firebaseUser) {
      response.status(HttpStatus.Unauthorized).json({
        error: 'unauthenticated',
        message: 'Firebase user missing on request.',
      });
      return;
    }

    try {
      const userRecord = await getUserRecordStore().get(firebaseUser.uid);
      response.json({ displayName: userRecord.displayName });
    } catch (error: unknown) {
      if (error instanceof FirebaseAuthUnavailableError) {
        response.status(HttpStatus.ServiceUnavailable).json({
          error: 'failed-precondition',
          message: `Firebase Admin is not configured. Set ${GameServerEnvironmentVariable.FirebaseServiceAccountPath}.`,
        });
        return;
      }
      if (error instanceof UserRecordNotFoundError) {
        response.status(HttpStatus.NotFound).json({
          error: 'not-found',
          message: 'User record not found.',
        });
        return;
      }
      const message = error instanceof Error ? error.message : 'Could not load user record.';
      response.status(HttpStatus.InternalServerError).json({ error: 'internal', message });
    }
  };
}
