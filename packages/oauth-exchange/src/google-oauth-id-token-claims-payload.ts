import { parseNonEmptyTrimmedStringOrThrow, parseRecordOrThrow } from '@paifu/parse';

/** Parsed claims from a verified Google OpenID Connect ID token. */
export type GoogleOAuthIdTokenClaims = Readonly<{
  subjectId: string;
}>;

export class GoogleOAuthIdTokenClaimsPayload {
  private constructor() {}

  static parse(raw: unknown): GoogleOAuthIdTokenClaims {
    const record = parseRecordOrThrow(raw, 'Google ID token claims must be a plain object');
    return {
      subjectId: parseNonEmptyTrimmedStringOrThrow(
        record['sub'],
        'Google ID token field "sub" must be a non-empty string',
      ),
    };
  }
}
