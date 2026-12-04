import { parseRecordOrThrow } from '@paifu/http';
import {
  type EpochMilliseconds,
  parseEpochMillisecondsOrThrow,
} from './epoch-milliseconds-parse.js';
import { type PublicUserId, PublicUserIdPayload } from './public-user-id-payload.js';

/** Caller-supplied fields for `users/{firebaseUserId}` (document id is the Firebase Auth uid). */
export type UserRecordUpsert = Readonly<{
  publicUserId: PublicUserId;
}>;

/** Stored shape of `users/{firebaseUserId}` after a read from Firestore. */
export type UserRecord = Readonly<{
  publicUserId: PublicUserId;
  createdAt: EpochMilliseconds;
  updatedAt: EpochMilliseconds;
}>;

export class UserRecordPayload {
  private constructor() {}

  static parseFirestore(raw: unknown): UserRecord {
    const data = parseRecordOrThrow(raw, 'User record must be a plain object');
    return {
      publicUserId: PublicUserIdPayload.parse(data['publicUserId']),
      createdAt: parseEpochMillisecondsOrThrow(
        data['createdAt'],
        'User record field "createdAt" must be epoch milliseconds',
      ),
      updatedAt: parseEpochMillisecondsOrThrow(
        data['updatedAt'],
        'User record field "updatedAt" must be epoch milliseconds',
      ),
    };
  }
}
