import {
  parseEpochMillisecondsOrThrow,
  parseNonEmptyTrimmedStringOrThrow,
  parseRecordOrThrow,
  type EpochMilliseconds,
} from '@paifu/parse';
import { type PublicUserId, PublicUserIdService } from './public-user-id-service.js';

/** Default `users.displayName` written at account creation and used when legacy docs omit the field. */
export const DEFAULT_TABLE_DISPLAY_NAME = 'Player';

/** Stored shape of `users/{firebaseUserId}` after a read from Firestore. */
export type UserRecord = Readonly<{
  publicUserId: PublicUserId;
  displayName: string;
  createdAt: EpochMilliseconds;
  updatedAt: EpochMilliseconds;
}>;

export class UserRecordPayload {
  private constructor() {}

  static parseFirestore(raw: unknown, publicUserIdService: PublicUserIdService): UserRecord {
    const data = parseRecordOrThrow(raw, 'User record must be a plain object');
    const displayNameRaw = data['displayName'];
    const displayName =
      displayNameRaw === undefined || displayNameRaw === null
        ? DEFAULT_TABLE_DISPLAY_NAME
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
