import {
  parseNonEmptyTrimmedStringOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
} from '@paifu/http';
import { AuthenticationProviderId } from './authentication-provider-id.js';
import {
  type EpochMilliseconds,
  parseEpochMillisecondsOrThrow,
} from './epoch-milliseconds-parse.js';

export enum OAuthSignInIdempotencyState {
  InProgress = 'in_progress',
  Succeeded = 'succeeded',
}

interface OAuthSignInIdempotencyBase {
  updatedAt: EpochMilliseconds;
}

export interface OAuthSignInIdempotencyInProgressRecord extends OAuthSignInIdempotencyBase {
  state: OAuthSignInIdempotencyState.InProgress;
  provider: AuthenticationProviderId;
  createdAt: EpochMilliseconds;
}

export interface OAuthSignInIdempotencySucceededRecord extends OAuthSignInIdempotencyBase {
  state: OAuthSignInIdempotencyState.Succeeded;
  customToken: string;
}

export type OAuthSignInIdempotencyRecord =
  OAuthSignInIdempotencyInProgressRecord | OAuthSignInIdempotencySucceededRecord;

export class OAuthSignInIdempotencyRecordPayload {
  private constructor() {}

  static parseFirestore(raw: unknown): OAuthSignInIdempotencyRecord {
    const data = parseRecordOrThrow(raw, 'OAuth sign-in idempotency record must be a plain object');
    const state = parseStringFromEnumOrThrow(
      data['state'],
      OAuthSignInIdempotencyState,
      'OAuth sign-in idempotency field "state" must be in_progress or succeeded',
    );
    const updatedAt = parseEpochMillisecondsOrThrow(
      data['updatedAt'],
      'OAuth sign-in idempotency field "updatedAt" must be epoch milliseconds',
    );

    if (state === OAuthSignInIdempotencyState.Succeeded) {
      return {
        state: OAuthSignInIdempotencyState.Succeeded,
        customToken: parseNonEmptyTrimmedStringOrThrow(
          data['customToken'],
          'Succeeded OAuth sign-in idempotency field "customToken" must be a non-empty string',
        ),
        updatedAt,
      };
    }

    return {
      state: OAuthSignInIdempotencyState.InProgress,
      provider: parseStringFromEnumOrThrow(
        data['provider'],
        AuthenticationProviderId,
        'In-progress OAuth sign-in idempotency field "provider" must be a known authentication provider',
      ),
      createdAt: parseEpochMillisecondsOrThrow(
        data['createdAt'],
        'In-progress OAuth sign-in idempotency field "createdAt" must be epoch milliseconds',
      ),
      updatedAt,
    };
  }
}
