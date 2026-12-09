import { cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';

/** Initializes the Admin SDK copy that Firestore stores and Auth token minting import. */
export function initializeFirebaseAdmin(serviceAccount: ServiceAccount): boolean {
  if (getApps().length > 0) {
    return true;
  }
  initializeApp({ credential: cert(serviceAccount) });
  return true;
}

export function getFirebaseAuth(): Auth | null {
  if (getApps().length === 0) {
    return null;
  }
  return getAuth();
}
