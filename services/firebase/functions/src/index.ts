import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret, defineString } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import { AuthenticationProviderId } from './authentication-provider-id';
import { exchangeGoogleAuthorizationCodeForCustomToken } from './google-oauth';
import { isRedirectUriAllowed } from './redirect-uri';

admin.initializeApp();

const googleOauthClientSecret = defineSecret('GOOGLE_OAUTH_CLIENT_SECRET');
const googleOauthClientId = defineString('GOOGLE_OAUTH_CLIENT_ID');
const oauthRedirectUriAllowlist = defineString('OAUTH_REDIRECT_URI_ALLOWLIST', {
  default: [
    'http://localhost:4200/auth/callback/google',
    'https://red-dragons-riichi-mahjong.web.app/auth/callback/google',
    'https://red-dragons-riichi-mahjong.firebaseapp.com/auth/callback/google',
  ].join(','),
});

interface ExchangeOAuthSignInRequest {
  provider: AuthenticationProviderId;
  authorizationCode: string;
  redirectUri: string;
}

interface ExchangeOAuthSignInResponse {
  customToken: string;
}

export const exchangeOAuthSignIn = onCall(
  {
    secrets: [googleOauthClientSecret],
  },
  async (request): Promise<ExchangeOAuthSignInResponse> => {
    const data = request.data as ExchangeOAuthSignInRequest | undefined;
    const provider = data?.provider;
    const authorizationCode = data?.authorizationCode?.trim();
    const redirectUri = data?.redirectUri?.trim();

    if (!provider || !authorizationCode || !redirectUri) {
      throw new HttpsError(
        'invalid-argument',
        'provider, authorizationCode, and redirectUri are required.',
      );
    }

    if (!isRedirectUriAllowed(redirectUri, oauthRedirectUriAllowlist.value())) {
      throw new HttpsError('invalid-argument', 'redirectUri is not allowlisted.');
    }

    const clientId = googleOauthClientId.value();
    const clientSecret = googleOauthClientSecret.value();
    if (!clientId || !clientSecret) {
      throw new HttpsError(
        'failed-precondition',
        'Google OAuth client credentials are not configured for Cloud Functions.',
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
      throw new HttpsError('invalid-argument', `Unsupported provider: ${provider}`);
    } catch (caughtError: unknown) {
      const message =
        caughtError instanceof Error ? caughtError.message : 'OAuth token exchange failed.';
      throw new HttpsError('internal', message);
    }
  },
);
