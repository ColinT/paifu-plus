import { AuthenticationProviderId } from './authentication-provider-id.js';
import type { ExchangeOAuthSignInRequest } from './exchange-oauth-sign-in-contract.js';
import { exchangeGoogleAuthorizationCodeForCustomToken } from './google-oauth.js';
import { isRedirectUriAllowed } from './redirect-uri.js';

export type {
  ExchangeOAuthSignInRequest,
  ExchangeOAuthSignInResponse,
} from './exchange-oauth-sign-in-contract.js';

export interface ExchangeOAuthSignInConfiguration {
  googleOauthClientId: string;
  googleOauthClientSecret: string;
  oauthRedirectUriAllowlist: string;
}

export type ExchangeOAuthSignInErrorCode = 'invalid-argument' | 'failed-precondition' | 'internal';

export class ExchangeOAuthSignInError extends Error {
  readonly code: ExchangeOAuthSignInErrorCode;

  constructor(code: ExchangeOAuthSignInErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export async function exchangeOAuthSignIn(
  request: ExchangeOAuthSignInRequest,
  configuration: ExchangeOAuthSignInConfiguration,
): Promise<{ customToken: string }> {
  const provider = request.provider;
  const authorizationCode = request.authorizationCode.trim();
  const redirectUri = request.redirectUri.trim();

  if (!provider || !authorizationCode || !redirectUri) {
    throw new ExchangeOAuthSignInError(
      'invalid-argument',
      'provider, authorizationCode, and redirectUri are required.',
    );
  }

  if (!isRedirectUriAllowed(redirectUri, configuration.oauthRedirectUriAllowlist)) {
    throw new ExchangeOAuthSignInError('invalid-argument', 'redirectUri is not allowlisted.');
  }

  const clientId = configuration.googleOauthClientId;
  const clientSecret = configuration.googleOauthClientSecret;
  if (!clientId || !clientSecret) {
    throw new ExchangeOAuthSignInError(
      'failed-precondition',
      'Google OAuth client credentials are not configured.',
    );
  }

  try {
    if (provider === AuthenticationProviderId.Google) {
      const customToken = await exchangeGoogleAuthorizationCodeForCustomToken({
        authorizationCode,
        redirectUri,
        clientId,
        clientSecret,
      });
      return { customToken };
    }
    throw new ExchangeOAuthSignInError('invalid-argument', `Unsupported provider: ${provider}`);
  } catch (caughtError: unknown) {
    if (caughtError instanceof ExchangeOAuthSignInError) {
      throw caughtError;
    }
    const message =
      caughtError instanceof Error ? caughtError.message : 'OAuth token exchange failed.';
    throw new ExchangeOAuthSignInError('internal', message);
  }
}
