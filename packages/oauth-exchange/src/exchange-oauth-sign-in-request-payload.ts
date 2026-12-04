import {
  createStringSet,
  parseNonEmptyTrimmedStringOrThrow,
  parseRecordOrThrow,
  parseStringFromSetOrThrow,
} from '@paifu/http';
import { AuthenticationProviderId } from './authentication-provider-id.js';

/** Parsed wire body for `POST /v1/exchange-oauth-sign-in` (client and server contract). */
export type ExchangeOAuthSignInRequest = Readonly<{
  provider: AuthenticationProviderId;
  authorizationCode: string;
  redirectUri: string;
  /** OAuth2 CSRF `state` from the callback; one exchange per value. */
  idempotencyKey: string;
}>;

const EXCHANGE_OAUTH_SIGN_IN_PROVIDER_SET = createStringSet(
  AuthenticationProviderId.Google,
  AuthenticationProviderId.Twitch,
);

export class ExchangeOAuthSignInRequestPayload {
  private constructor() {}

  /** Trusted caller (e.g. Angular client) — validates the same invariants as {@link parse}. */
  static create(fields: ExchangeOAuthSignInRequest): ExchangeOAuthSignInRequest {
    return ExchangeOAuthSignInRequestPayload.parse(fields);
  }

  /** Untrusted JSON from `readJsonBody` or an HTTP client. */
  static parse(raw: unknown): ExchangeOAuthSignInRequest {
    const record = parseRecordOrThrow(raw, 'Exchange OAuth sign-in body must be a JSON object');
    return {
      provider: parseStringFromSetOrThrow(
        record['provider'],
        EXCHANGE_OAUTH_SIGN_IN_PROVIDER_SET,
        'Exchange OAuth sign-in field "provider" must be a known authentication provider',
      ),
      authorizationCode: parseNonEmptyTrimmedStringOrThrow(
        record['authorizationCode'],
        'Exchange OAuth sign-in field "authorizationCode" must be a non-empty string',
      ),
      redirectUri: parseNonEmptyTrimmedStringOrThrow(
        record['redirectUri'],
        'Exchange OAuth sign-in field "redirectUri" must be a non-empty string',
      ),
      idempotencyKey: parseNonEmptyTrimmedStringOrThrow(
        record['idempotencyKey'],
        'Exchange OAuth sign-in field "idempotencyKey" must be a non-empty string',
      ),
    };
  }
}
