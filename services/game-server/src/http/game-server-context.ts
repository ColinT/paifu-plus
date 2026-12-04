import type { ExchangeOAuthSignInConfiguration } from '@paifu/oauth-exchange';

/** Shared runtime configuration for HTTP routes and middleware. */
export interface GameServerContext {
  /** Comma-separated browser origins allowed for `/v1` CORS (`AUTH_EXCHANGE_CORS_ORIGINS`). */
  corsOriginsAllowlist: string;
  isFirebaseReady: boolean;
  oauthExchangeConfiguration: ExchangeOAuthSignInConfiguration | null;
}
