import type { ExchangeOAuthSignInConfiguration } from '@paifu/oauth-exchange';
import { GameServerEnvironmentDefault } from './game-server-environment-default.js';
import { GameServerEnvironmentVariable } from './game-server-environment-variable.js';
import { loadGameServerDotenv } from './load-game-server-dotenv.js';

export interface GameServerOAuthExchangeEnvironment {
  twitchOauthClientId: string;
  twitchOauthClientSecret: string;
  oauthRedirectUriAllowlist: string;
  twitchOauthUserAllowlist: string;
}

/** Typed configuration for `@paifu/game-server`. Populated from `.env` + process environment. */
export interface GameServerEnvironment {
  port: number;
  /** Comma-separated values from `AUTH_EXCHANGE_CORS_ORIGIN`. */
  authExchangeCorsOriginAllowlist: string;
  /** Inline service account JSON; used when unset path or in containers (JSON wins if both set). */
  firebaseServiceAccountJson: string | null;
  firebaseServiceAccountPath: string | null;
  /** Present only when Twitch OAuth, redirect allowlist, and user allowlist are fully configured. */
  oauthExchange: GameServerOAuthExchangeEnvironment | null;
}

function readTrimmedEnvironmentVariable(name: GameServerEnvironmentVariable): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

function readOAuthExchangeEnvironment(): GameServerOAuthExchangeEnvironment | null {
  const twitchOauthClientId = readTrimmedEnvironmentVariable(
    GameServerEnvironmentVariable.TwitchOauthClientId,
  );
  const twitchOauthClientSecret = readTrimmedEnvironmentVariable(
    GameServerEnvironmentVariable.TwitchOauthClientSecret,
  );
  const oauthRedirectUriAllowlist = readTrimmedEnvironmentVariable(
    GameServerEnvironmentVariable.OauthRedirectUriAllowlist,
  );
  const twitchOauthUserAllowlist = readTrimmedEnvironmentVariable(
    GameServerEnvironmentVariable.TwitchOauthUserAllowlist,
  );

  if (
    !twitchOauthClientId ||
    !twitchOauthClientSecret ||
    !oauthRedirectUriAllowlist ||
    !twitchOauthUserAllowlist
  ) {
    return null;
  }

  return {
    twitchOauthClientId,
    twitchOauthClientSecret,
    oauthRedirectUriAllowlist,
    twitchOauthUserAllowlist,
  };
}

/** Loads dotenv from `services/game-server/.env`, then reads and normalizes env vars. */
export function loadGameServerEnvironment(): GameServerEnvironment {
  loadGameServerDotenv();

  const portRaw = readTrimmedEnvironmentVariable(GameServerEnvironmentVariable.Port);
  const port = portRaw ? Number(portRaw) : GameServerEnvironmentDefault.port;

  return {
    port: Number.isFinite(port) ? port : GameServerEnvironmentDefault.port,
    authExchangeCorsOriginAllowlist:
      readTrimmedEnvironmentVariable(GameServerEnvironmentVariable.AuthExchangeCorsOrigin) ??
      GameServerEnvironmentDefault.authExchangeCorsOriginAllowlist,
    firebaseServiceAccountJson: readTrimmedEnvironmentVariable(
      GameServerEnvironmentVariable.FirebaseServiceAccountJson,
    ),
    firebaseServiceAccountPath: readTrimmedEnvironmentVariable(
      GameServerEnvironmentVariable.FirebaseServiceAccountPath,
    ),
    oauthExchange: readOAuthExchangeEnvironment(),
  };
}

export function toExchangeOAuthSignInConfiguration(
  oauthExchange: GameServerOAuthExchangeEnvironment,
): ExchangeOAuthSignInConfiguration {
  return {
    twitchOauthClientId: oauthExchange.twitchOauthClientId,
    twitchOauthClientSecret: oauthExchange.twitchOauthClientSecret,
    oauthRedirectUriAllowlist: oauthExchange.oauthRedirectUriAllowlist,
    twitchOauthUserAllowlist: oauthExchange.twitchOauthUserAllowlist,
  };
}

export { GameServerEnvironmentDefault } from './game-server-environment-default.js';
export { GameServerEnvironmentVariable } from './game-server-environment-variable.js';
