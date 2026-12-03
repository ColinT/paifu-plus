import type { ExchangeOAuthSignInConfiguration } from '@paifu/oauth-exchange';

/** Shared runtime configuration for HTTP routes and middleware. */
export interface GameServerContext {
  corsOrigin: string;
  isFirebaseReady: boolean;
  oauthExchangeConfiguration: ExchangeOAuthSignInConfiguration | null;
}
