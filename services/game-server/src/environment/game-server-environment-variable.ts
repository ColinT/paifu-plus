/** Names of environment variables read by `loadGameServerEnvironment()`. */
export enum GameServerEnvironmentVariable {
  AuthExchangeCorsOrigin = 'AUTH_EXCHANGE_CORS_ORIGIN',
  FirebaseServiceAccountPath = 'FIREBASE_SERVICE_ACCOUNT_PATH',
  GoogleOauthClientId = 'GOOGLE_OAUTH_CLIENT_ID',
  GoogleOauthClientSecret = 'GOOGLE_OAUTH_CLIENT_SECRET',
  OauthRedirectUriAllowlist = 'OAUTH_REDIRECT_URI_ALLOWLIST',
  Port = 'PORT',
}
