import { parseNonEmptyTrimmedStringOrThrow, parseRecordOrThrow } from '@paifu/parse';

/** Parsed Twitch `GET /oauth2/validate` JSON body. */
export type TwitchOAuthValidateResponse = Readonly<{
  userId: string;
}>;

export class TwitchOAuthValidateResponsePayload {
  private constructor() {}

  static parse(raw: unknown): TwitchOAuthValidateResponse {
    const record = parseRecordOrThrow(raw, 'Twitch validate response must be a JSON object');
    return {
      userId: parseNonEmptyTrimmedStringOrThrow(
        record['user_id'],
        'Twitch validate response field "user_id" must be a non-empty string',
      ),
    };
  }
}
