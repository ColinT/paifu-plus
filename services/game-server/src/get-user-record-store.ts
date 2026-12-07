import { UserRecordStore } from '@paifu/oauth-exchange';
import { FirebaseAuthUnavailableError } from './auth/verify-firebase-id-token.js';
import { getFirebaseAuth } from './firebase-admin.js';

let userRecordStore: UserRecordStore | undefined;

export function getUserRecordStore(): UserRecordStore {
  if (getFirebaseAuth() === null) {
    throw new FirebaseAuthUnavailableError();
  }
  userRecordStore ??= new UserRecordStore();
  return userRecordStore;
}
