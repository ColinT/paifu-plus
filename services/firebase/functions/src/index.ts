import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret, defineString } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import {
  DEFAULT_OAUTH_REDIRECT_URI_ALLOWLIST,
  exchangeOAuthSignIn as runExchangeOAuthSignIn,
  ExchangeOAuthSignInError,
  type ExchangeOAuthSignInRequest,
} from '@paifu/oauth-exchange';

admin.initializeApp();

const googleOauthClientSecret = defineSecret('GOOGLE_OAUTH_CLIENT_SECRET');
const googleOauthClientId = defineString('GOOGLE_OAUTH_CLIENT_ID');
const oauthRedirectUriAllowlist = defineString('OAUTH_REDIRECT_URI_ALLOWLIST', {
  default: DEFAULT_OAUTH_REDIRECT_URI_ALLOWLIST,
});

export const exchangeOAuthSignIn = onCall(
  {
    secrets: [googleOauthClientSecret],
  },
  async (request): Promise<{ customToken: string }> => {
    const data = request.data as ExchangeOAuthSignInRequest | undefined;
    try {
      return await runExchangeOAuthSignIn(
        {
          provider: data?.provider as ExchangeOAuthSignInRequest['provider'],
          authorizationCode: data?.authorizationCode ?? '',
          redirectUri: data?.redirectUri ?? '',
        },
        {
          googleOauthClientId: googleOauthClientId.value(),
          googleOauthClientSecret: googleOauthClientSecret.value(),
          oauthRedirectUriAllowlist: oauthRedirectUriAllowlist.value(),
        },
      );
    } catch (caughtError: unknown) {
      if (caughtError instanceof ExchangeOAuthSignInError) {
        throw new HttpsError(caughtError.code, caughtError.message);
      }
      throw caughtError;
    }
  },
);
