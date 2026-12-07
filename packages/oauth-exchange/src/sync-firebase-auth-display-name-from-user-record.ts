import { getAuth } from 'firebase-admin/auth';
import type { UserRecordStore } from './firestore/user-record-store.js';

/** Align Firebase Auth `displayName` with Firestore `users.displayName` for client SDK labels. */
export async function syncFirebaseAuthDisplayNameFromUserRecord(
  firebaseUserId: string,
  userRecordStore: UserRecordStore,
): Promise<void> {
  const userRecord = await userRecordStore.get(firebaseUserId);
  const firebaseAuth = getAuth();
  const authUser = await firebaseAuth.getUser(firebaseUserId);
  if (authUser.displayName === userRecord.displayName) {
    return;
  }
  await firebaseAuth.updateUser(firebaseUserId, { displayName: userRecord.displayName });
}
