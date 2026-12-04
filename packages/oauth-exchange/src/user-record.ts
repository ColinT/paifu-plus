import type { EpochMilliseconds } from './epoch-milliseconds-parse.js';

/** Caller-supplied fields for `users/{firebaseUserId}` (document id is the Firebase Auth uid). */
export type UserRecordUpsert = Readonly<{
  publicPlayerId: string;
}>;

/** Stored shape of `users/{firebaseUserId}` after a read from Firestore. */
export type UserRecord = Readonly<{
  publicPlayerId: string;
  createdAt: EpochMilliseconds;
  updatedAt: EpochMilliseconds;
}>;
