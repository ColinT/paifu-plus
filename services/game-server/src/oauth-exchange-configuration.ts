import {
  DEFAULT_OAUTH_REDIRECT_URI_ALLOWLIST,
  type ExchangeOAuthSignInConfiguration,
} from '@paifu/oauth-exchange';

export function getOAuthExchangeConfiguration(): ExchangeOAuthSignInConfiguration | undefined {
  const googleOauthClientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() ?? '';
  const googleOauthClientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim() ?? '';
  if (!googleOauthClientId || !googleOauthClientSecret) {
    return undefined;
  }

  return {
    googleOauthClientId,
    googleOauthClientSecret,
    oauthRedirectUriAllowlist:
      process.env.OAUTH_REDIRECT_URI_ALLOWLIST?.trim() ?? DEFAULT_OAUTH_REDIRECT_URI_ALLOWLIST,
  };
}
