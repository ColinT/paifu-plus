import { parseRecordOrThrow, parseStringOrThrow } from '@paifu/http';
import {
  type EpochMilliseconds,
  parseEpochMillisecondsOrThrow,
} from './epoch-milliseconds-parse.js';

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

export class UserRecordPayload {
  private constructor() {}

  static parseFirestore(raw: unknown): UserRecord {
    const data = parseRecordOrThrow(raw, 'User record must be a plain object');
    return {
      publicPlayerId: parseStringOrThrow(
        data['publicPlayerId'],
        'User record field "publicPlayerId" must be a string',
      ),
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

  static parseFirestoreLenient(raw: unknown): UserRecord | null {
    if (raw === undefined) {
      return null;
    }
    try {
      return UserRecordPayload.parseFirestore(raw);
    } catch {
      return null;
    }
  }
}
