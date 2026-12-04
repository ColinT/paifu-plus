import { parseNonEmptyTrimmedStringOrThrow, parseRecordOrThrow } from '@paifu/parse';

/** Parsed Google OAuth token exchange fields we use (`oauthClient.getToken`). */
export type GoogleOAuthTokenResponse = Readonly<{
  idToken: string;
}>;

export class GoogleOAuthTokenResponsePayload {
  private constructor() {}

  static parse(raw: unknown): GoogleOAuthTokenResponse {
    const record = parseRecordOrThrow(raw, 'Google token response must be a plain object');
    return {
      idToken: parseNonEmptyTrimmedStringOrThrow(
        record['id_token'],
        'Google token response field "id_token" must be a non-empty string',
      ),
    };
  }
}
