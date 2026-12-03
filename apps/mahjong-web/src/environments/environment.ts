import { firebaseConfig } from './firebase';

export const environment = {
  production: false,
  firebase: firebaseConfig,
  /** OAuth 2.0 Web client ID (same app as the Cloud Function token exchange). */
  googleOAuthClientId: '',
  /** HTTP base URL for `@paifu/game-server` OAuth exchange (`POST /v1/exchange-oauth-sign-in`). */
  authExchangeBaseUrl: 'http://127.0.0.1:8080',
  isGameServerPingEnabled: true,
  gameServerUrl: 'ws://localhost:8080',
};
