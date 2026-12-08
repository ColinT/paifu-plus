import type { Request, RequestHandler, Response } from 'express';
import { HttpApiErrorCode, HttpStatus } from '@paifu/http';
import { UserRecordNotFoundError, UserRecordStore } from '@paifu/oauth-exchange';
import { getFirebaseUserForExpressRequest } from '../../../auth/get-firebase-user-for-request.js';
import { FirebaseAuthUnavailableError } from '../../../auth/verify-firebase-id-token.js';
import { GameServerEnvironmentVariable } from '../../../environment/game-server-environment.js';

export function createUserRecordHandler(): RequestHandler {
  return async function userRecordHandler(request: Request, response: Response): Promise<void> {
    const firebaseUser = getFirebaseUserForExpressRequest(request);
    if (!firebaseUser) {
      response.status(HttpStatus.Unauthorized).json({
        error: HttpApiErrorCode.Unauthenticated,
        message: 'Firebase user missing on request.',
      });
      return;
    }

    try {
      const userRecord = await UserRecordStore.getInstance().get(firebaseUser.uid);
      response.json({ displayName: userRecord.displayName });
    } catch (error: unknown) {
      if (error instanceof FirebaseAuthUnavailableError) {
        response.status(HttpStatus.ServiceUnavailable).json({
          error: HttpApiErrorCode.FailedPrecondition,
          message: `Firebase Admin is not configured. Set ${GameServerEnvironmentVariable.FirebaseServiceAccountPath}.`,
        });
        return;
      }
      if (error instanceof UserRecordNotFoundError) {
        response.status(HttpStatus.NotFound).json({
          error: HttpApiErrorCode.NotFound,
          message: 'User record not found.',
        });
        return;
      }
      const message = error instanceof Error ? error.message : 'Could not load user record.';
      response.status(HttpStatus.InternalServerError).json({
        error: HttpApiErrorCode.Internal,
        message,
      });
    }
  };
}
