import { parseRecordOrThrow } from '@paifu/http';
import {
  type EpochMilliseconds,
  parseEpochMillisecondsOrThrow,
} from './epoch-milliseconds-parse.js';
import { type PublicUserId, PublicUserIdService } from './public-user-id-service.js';

/** Stored shape of `users/{firebaseUserId}` after a read from Firestore. */
export type UserRecord = Readonly<{
  publicUserId: PublicUserId;
  createdAt: EpochMilliseconds;
  updatedAt: EpochMilliseconds;
}>;

export class UserRecordPayload {
  private constructor() {}

  static parseFirestore(
    raw: unknown,
    firebaseUserId: string,
    publicUserIdService: PublicUserIdService,
  ): UserRecord {
    const data = parseRecordOrThrow(raw, 'User record must be a plain object');
    const publicUserId = PublicUserIdService.parseFormattedPublicUserId(data['publicUserId']);
    if (!publicUserIdService.verify(firebaseUserId, publicUserId)) {
      throw new Error('User record field "publicUserId" does not match firebaseUserId');
    }
    return {
      publicUserId,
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
