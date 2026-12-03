import type { AuthenticationProviderId } from './authentication-provider-id.js';

/** HTTP JSON body for `POST /v1/exchange-oauth-sign-in` (browser + game-server). */
export interface ExchangeOAuthSignInRequest {
  provider: AuthenticationProviderId;
  authorizationCode: string;
  redirectUri: string;
}

export interface ExchangeOAuthSignInResponse {
  customToken: string;
}
