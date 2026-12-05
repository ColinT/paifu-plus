import type { DecodedIdToken } from 'firebase-admin/auth';
import { getFirebaseAuth } from '../firebase-admin.js';

export class FirebaseAuthUnavailableError extends Error {
  constructor() {
    super('Firebase Admin is not configured');
    this.name = 'FirebaseAuthUnavailableError';
  }
}

export class FirebaseIdTokenInvalidError extends Error {
  constructor() {
    super('Firebase ID token verification failed');
    this.name = 'FirebaseIdTokenInvalidError';
  }
}

/** Verifies a Firebase ID token from WebSocket `join_room` (same tokens as REST Bearer auth). */
export async function verifyFirebaseIdToken(idToken: string): Promise<DecodedIdToken> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new FirebaseAuthUnavailableError();
  }
  const trimmed = idToken.trim();
  if (!trimmed) {
    throw new FirebaseIdTokenInvalidError();
  }
  try {
    return await auth.verifyIdToken(trimmed);
  } catch {
    throw new FirebaseIdTokenInvalidError();
  }
}
