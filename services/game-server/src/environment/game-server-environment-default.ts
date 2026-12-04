import { LocalDevelopmentDefault } from '@paifu/local-development';

/** Default values when an env var is unset (see `GameServerEnvironmentVariable`). */
export const GameServerEnvironmentDefault = {
  mahjongWebOrigin: LocalDevelopmentDefault.mahjongWebOrigin,
  authExchangeCorsOrigins: LocalDevelopmentDefault.mahjongWebOrigin,
  port: LocalDevelopmentDefault.gameServerPort,
} as const;
