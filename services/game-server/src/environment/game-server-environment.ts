import type { ExchangeOAuthSignInConfiguration } from '@paifu/oauth-exchange';
import { GameServerEnvironmentDefault } from './game-server-environment-default.js';
import { GameServerEnvironmentVariable } from './game-server-environment-variable.js';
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
  /** Inline service account JSON; used when unset path or in containers (JSON wins if both set). */
  firebaseServiceAccountJson: string | null;
  firebaseServiceAccountPath: string | null;
  /** Present only when Google OAuth + redirect allowlist are fully configured. */
  oauthExchange: GameServerOAuthExchangeEnvironment | null;
}

function readTrimmedEnvironmentVariable(name: GameServerEnvironmentVariable): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

function readOAuthExchangeEnvironment(): GameServerOAuthExchangeEnvironment | null {
  const googleOauthClientId = readTrimmedEnvironmentVariable(
    GameServerEnvironmentVariable.GoogleOauthClientId,
  );
  const googleOauthClientSecret = readTrimmedEnvironmentVariable(
    GameServerEnvironmentVariable.GoogleOauthClientSecret,
  );
  const oauthRedirectUriAllowlist = readTrimmedEnvironmentVariable(
    GameServerEnvironmentVariable.OauthRedirectUriAllowlist,
  );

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

  const portRaw = readTrimmedEnvironmentVariable(GameServerEnvironmentVariable.Port);
  const port = portRaw ? Number(portRaw) : GameServerEnvironmentDefault.port;

  return {
    port: Number.isFinite(port) ? port : GameServerEnvironmentDefault.port,
    authExchangeCorsOrigin:
      readTrimmedEnvironmentVariable(GameServerEnvironmentVariable.AuthExchangeCorsOrigin) ??
      GameServerEnvironmentDefault.mahjongWebOrigin,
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
    googleOauthClientId: oauthExchange.googleOauthClientId,
    googleOauthClientSecret: oauthExchange.googleOauthClientSecret,
    oauthRedirectUriAllowlist: oauthExchange.oauthRedirectUriAllowlist,
  };
}

export { GameServerEnvironmentDefault } from './game-server-environment-default.js';
export { GameServerEnvironmentVariable } from './game-server-environment-variable.js';
