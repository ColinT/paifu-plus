import type { DecodedIdToken } from 'firebase-admin/auth';

/** Display name shown at the table; derived from verified Firebase claims only. */
export function displayNameFromFirebaseUser(firebaseUser: DecodedIdToken): string {
  const fromName = typeof firebaseUser.name === 'string' ? firebaseUser.name.trim() : '';
  if (fromName) {
    return fromName;
  }
  const fromEmail = typeof firebaseUser.email === 'string' ? firebaseUser.email.trim() : '';
  if (fromEmail) {
    return fromEmail;
  }
  return `Player ${firebaseUser.uid.slice(-4)}`;
}