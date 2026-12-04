import { randomUUID } from 'node:crypto';
import type { FieldValue, Timestamp } from 'firebase-admin/firestore';

/** Caller-supplied fields for `users/{firebaseUserId}` (document id is the Firebase Auth uid). */
export type UserRecordUpsert = Readonly<{
  publicPlayerId: string;
}>;

/** Stored shape of `users/{firebaseUserId}` after a read from Firestore. */
export type UserRecord = Readonly<{
  publicPlayerId: string;
  createdAt: FieldValue | Timestamp;
  updatedAt: FieldValue | Timestamp;
}>;

export function createUserRecord(publicPlayerId: string = randomUUID()): UserRecordUpsert {
  return { publicPlayerId };
}
