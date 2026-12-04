import { AuthenticationProviderId } from './authentication-provider-id.js';
import type { ExchangeOAuthSignInRequest } from './exchange-oauth-sign-in-request-payload.js';
import {
  ExchangeOAuthSignInError,
  ExchangeOAuthSignInErrorCode,
} from './exchange-oauth-sign-in-error.js';
import { OAuthSignInIdempotencyStore } from './firestore/oauth-sign-in-idempotency-store.js';
import { isRedirectUriAllowed } from './redirect-uri.js';
import { exchangeTwitchAuthorizationCodeForCustomToken } from './twitch-oauth.js';

export type {
  ExchangeOAuthSignInRequest,
  ExchangeOAuthSignInResponse,
} from './exchange-oauth-sign-in-contract.js';
export {
  ExchangeOAuthSignInError,
  ExchangeOAuthSignInErrorCode,
} from './exchange-oauth-sign-in-error.js';

export interface ExchangeOAuthSignInConfiguration {
  twitchOauthClientId: string;
  twitchOauthClientSecret: string;
  oauthRedirectUriAllowlist: string;
  twitchOauthUserAllowlist: string;
}

export async function exchangeOAuthSignIn(
  request: ExchangeOAuthSignInRequest,
  configuration: ExchangeOAuthSignInConfiguration,
): Promise<{ customToken: string }> {
  const { provider, authorizationCode, redirectUri, idempotencyKey } = request;

  if (!isRedirectUriAllowed(redirectUri, configuration.oauthRedirectUriAllowlist)) {
    throw new ExchangeOAuthSignInError(
      ExchangeOAuthSignInErrorCode.InvalidArgument,
      'redirectUri is not allowlisted.',
    );
  }

  if (provider === AuthenticationProviderId.Google) {
    throw new ExchangeOAuthSignInError(
      ExchangeOAuthSignInErrorCode.FailedPrecondition,
      'Google sign-in is not available.',
    );
  }

  const clientId = configuration.twitchOauthClientId;
  const clientSecret = configuration.twitchOauthClientSecret;
  if (!clientId || !clientSecret) {
    throw new ExchangeOAuthSignInError(
      ExchangeOAuthSignInErrorCode.FailedPrecondition,
      'Twitch OAuth client credentials are not configured.',
    );
  }

  const idempotencyStore = new OAuthSignInIdempotencyStore();

  try {
    if (provider === AuthenticationProviderId.Twitch) {
      const customToken = await idempotencyStore.run(idempotencyKey, provider, () =>
        exchangeTwitchAuthorizationCodeForCustomToken({
          authorizationCode,
          redirectUri,
          clientId,
          clientSecret,
          twitchOauthUserAllowlist: configuration.twitchOauthUserAllowlist,
        }),
      );
      return { customToken };
    }
    throw new ExchangeOAuthSignInError(
      ExchangeOAuthSignInErrorCode.InvalidArgument,
      `Unsupported provider: ${provider}`,
    );
  } catch (caughtError: unknown) {
    if (caughtError instanceof ExchangeOAuthSignInError) {
      throw caughtError;
    }
    const message =
      caughtError instanceof Error ? caughtError.message : 'OAuth token exchange failed.';
    throw new ExchangeOAuthSignInError(ExchangeOAuthSignInErrorCode.Internal, message);
  }
}
