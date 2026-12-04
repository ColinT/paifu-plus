/** Names of environment variables read by `loadGameServerEnvironment()`. */
export enum GameServerEnvironmentVariable {
  /** Comma-separated browser origins for `/v1` CORS (exact match on request `Origin`). */
  AuthExchangeCorsOrigins = 'AUTH_EXCHANGE_CORS_ORIGINS',
  /** Firebase Admin service account JSON (preferred in Docker / Suga). */
  FirebaseServiceAccountJson = 'FIREBASE_SERVICE_ACCOUNT_JSON',
  FirebaseServiceAccountPath = 'FIREBASE_SERVICE_ACCOUNT_PATH',
  OauthRedirectUriAllowlist = 'OAUTH_REDIRECT_URI_ALLOWLIST',
  /** HMAC pepper for deterministic `users.publicUserId` values. */
  PublicUserIdPepper = 'PUBLIC_USER_ID_PEPPER',
  Port = 'PORT',
  TwitchOauthClientId = 'TWITCH_OAUTH_CLIENT_ID',
  TwitchOauthClientSecret = 'TWITCH_OAUTH_CLIENT_SECRET',
  TwitchOauthUserAllowlist = 'TWITCH_OAUTH_USER_ALLOWLIST',
}
