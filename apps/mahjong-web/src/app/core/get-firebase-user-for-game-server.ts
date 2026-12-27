import { Auth as FirebaseAuth, type User } from '@angular/fire/auth';
import { getSentenceCaseUserMessage } from '@paifu/game-protocol';
import type { AuthenticationService } from './authentication.service.js';

export async function getFirebaseUserForGameServer(
  authentication: AuthenticationService,
  firebaseAuthentication: FirebaseAuth | null,
): Promise<User> {
  if (!authentication.isConfigured || firebaseAuthentication === null) {
    throw new Error(
      'Firebase web config is not set. Add the SDK snippet from project settings to src/environments/firebase.ts.',
    );
  }
  await firebaseAuthentication.authStateReady();
  const firebaseUser = firebaseAuthentication.currentUser;
  if (firebaseUser === null) {
    throw new Error(
      'No active sign-in session. Open the login page and sign in again before joining a room.',
    );
  }
  return firebaseUser;
}

export function getGameServerConnectionErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'Could not connect to the game server.';
  }
  switch (error.message) {
    case 'Invalid or expired ID token':
      return 'Your sign-in session expired. Sign in again from the login page, then retry.';
    case 'WebSocket closed before authentication':
      return 'Lost connection to the game server before sign-in completed. Check your network and try again.';
    case 'WebSocket failed':
      return 'Could not reach the game server. Confirm it is running and the game server URL is configured.';
    case 'WebSocket closed before room state':
      return 'Disconnected from the game server before the room loaded. Try again.';
    default:
      return getSentenceCaseUserMessage(error.message);
  }
}
