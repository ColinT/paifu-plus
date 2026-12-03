/** Default values when an env var is unset (see `GameServerEnvironmentVariable`). */
export const GameServerEnvironmentDefault = {
  authExchangeCorsOrigin: 'http://localhost:4200',
  port: 8080,
} as const;
