import {
  parseEpochMillisecondsOrThrow,
  parseNonEmptyTrimmedStringOrThrow,
  parseRecordOrThrow,
  type EpochMilliseconds,
} from '@paifu/parse';
import { type PublicUserId, PublicUserIdService } from './public-user-id-service.js';

/** Stored shape of `users/{firebaseUserId}` after a read from Firestore. */
export type UserRecord = Readonly<{
  publicUserId: PublicUserId;
  /** Optional table-facing name; defaults to {@link publicUserId} when unset. */
  displayName?: string;
  createdAt: EpochMilliseconds;
  updatedAt: EpochMilliseconds;
}>;

/** Name shown at the mahjong table and in match snapshots. */
export function tableDisplayNameFromUserRecord(userRecord: UserRecord): string {
  return userRecord.displayName ?? userRecord.publicUserId;
}

export class UserRecordPayload {
  private constructor() {}

  static parseFirestore(raw: unknown, publicUserIdService: PublicUserIdService): UserRecord {
    const data = parseRecordOrThrow(raw, 'User record must be a plain object');
    const displayNameRaw = data['displayName'];
    const displayName =
      displayNameRaw === undefined || displayNameRaw === null
        ? undefined
        : parseNonEmptyTrimmedStringOrThrow(
            displayNameRaw,
            'User record field "displayName" must be a non-empty string',
          );

    return {
      publicUserId: publicUserIdService.parseFormattedPublicUserId(data['publicUserId']),
      displayName,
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
