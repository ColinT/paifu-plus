import { UserRecordStore, tableDisplayNameFromUserRecord } from '@paifu/oauth-exchange';

export class UserRecordNotFoundError extends Error {
  constructor(readonly firebaseUserId: string) {
    super(`Firestore user record not found for uid ${firebaseUserId}`);
    this.name = 'UserRecordNotFoundError';
  }
}

/** Table display name from `users/{firebaseUserId}` (not ID token claims). */
export async function playerDisplayNameFromUserRecord(firebaseUserId: string): Promise<string> {
  const userRecord = await new UserRecordStore().get(firebaseUserId);
  if (!userRecord) {
    throw new UserRecordNotFoundError(firebaseUserId);
  }
  return tableDisplayNameFromUserRecord(userRecord);
}
