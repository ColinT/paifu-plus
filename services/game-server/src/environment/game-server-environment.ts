import type { ExchangeOAuthSignInConfiguration } from '@paifu/oauth-exchange';
import { loadGameServerDotenv } from './load-game-server-dotenv.js';

export interface GameServerOAuthExchangeEnvironment {
  googleOauthClientId: string;
  googleOauthClientSecret: string;
  oauthRedirectUriAllowlist: string;
}

/** Typed configuration for `@paifu/game-server`. Populated from `.env` + process environment. */
export interface GameServerEnvironment {
  port: number;
  authExchangeCorsOrigin: string;
  firebaseServiceAccountPath: string | null;
  /** Present only when Google OAuth + redirect allowlist are fully configured. */
  oauthExchange: GameServerOAuthExchangeEnvironment | null;
}

function readTrimmedEnvironmentVariable(name: string): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

function readOAuthExchangeEnvironment(): GameServerOAuthExchangeEnvironment | null {
  const googleOauthClientId = readTrimmedEnvironmentVariable('GOOGLE_OAUTH_CLIENT_ID');
  const googleOauthClientSecret = readTrimmedEnvironmentVariable('GOOGLE_OAUTH_CLIENT_SECRET');
  const oauthRedirectUriAllowlist = readTrimmedEnvironmentVariable('OAUTH_REDIRECT_URI_ALLOWLIST');

  if (!googleOauthClientId || !googleOauthClientSecret || !oauthRedirectUriAllowlist) {
    return null;
  }

  return {
    googleOauthClientId,
    googleOauthClientSecret,
    oauthRedirectUriAllowlist,
  };
}

/** Loads dotenv from `services/game-server/.env`, then reads and normalizes env vars. */
export function loadGameServerEnvironment(): GameServerEnvironment {
  loadGameServerDotenv();

  const portRaw = readTrimmedEnvironmentVariable('PORT');
  const port = portRaw ? Number(portRaw) : 8080;

  return {
    port: Number.isFinite(port) ? port : 8080,
    authExchangeCorsOrigin:
      readTrimmedEnvironmentVariable('AUTH_EXCHANGE_CORS_ORIGIN') ?? 'http://localhost:4200',
    firebaseServiceAccountPath: readTrimmedEnvironmentVariable('FIREBASE_SERVICE_ACCOUNT_PATH'),
    oauthExchange: readOAuthExchangeEnvironment(),
  };
}

export function toExchangeOAuthSignInConfiguration(
  oauthExchange: GameServerOAuthExchangeEnvironment,
): ExchangeOAuthSignInConfiguration {
  return {
    googleOauthClientId: oauthExchange.googleOauthClientId,
    googleOauthClientSecret: oauthExchange.googleOauthClientSecret,
    oauthRedirectUriAllowlist: oauthExchange.oauthRedirectUriAllowlist,
  };
}
