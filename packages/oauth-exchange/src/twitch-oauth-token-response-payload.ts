import { parseNonEmptyTrimmedStringOrThrow, parseRecordOrThrow } from '@paifu/parse';

/** Parsed Twitch `POST /oauth2/token` JSON body (fields we use). */
export type TwitchOAuthTokenResponse = Readonly<{
  accessToken: string;
}>;

export class TwitchOAuthTokenResponsePayload {
  private constructor() {}

  static parse(raw: unknown): TwitchOAuthTokenResponse {
    const record = parseRecordOrThrow(raw, 'Twitch token response must be a JSON object');
    return {
      accessToken: parseNonEmptyTrimmedStringOrThrow(
        record['access_token'],
        'Twitch token response field "access_token" must be a non-empty string',
      ),
    };
  }
}
