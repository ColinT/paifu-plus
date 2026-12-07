import type { RequestHandler } from 'express';
import { HttpStatus } from '@paifu/http';
import { UserRecordNotFoundError, UserRecordStore } from '@paifu/oauth-exchange';
import { getFirebaseUserForExpressRequest } from '../../../auth/get-firebase-user-for-request.js';
import type { GameServerContext } from '../../game-server-context.js';

export function createPlayerProfileHandler(context: GameServerContext): RequestHandler {
  return async (request, response) => {
    if (!context.isFirebaseReady) {
      response.status(HttpStatus.ServiceUnavailable).json({
        error: 'failed-precondition',
        message: 'Firebase Admin is not configured.',
      });
      return;
    }
    const firebaseUser = getFirebaseUserForExpressRequest(request);
    if (!firebaseUser) {
      response.status(HttpStatus.Unauthorized).json({
        error: 'unauthenticated',
        message: 'Missing or invalid Firebase ID token.',
      });
      return;
    }
    try {
      const userRecord = await new UserRecordStore().get(firebaseUser.uid);
      response.status(HttpStatus.Ok).json({ displayName: userRecord.displayName });
    } catch (error) {
      if (error instanceof UserRecordNotFoundError) {
        response.status(HttpStatus.NotFound).json({
          error: 'not-found',
          message: 'User profile not found.',
        });
        return;
      }
      throw error;
    }
  };
}
