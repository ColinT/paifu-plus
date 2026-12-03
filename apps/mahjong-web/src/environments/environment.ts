import { firebaseConfig } from './firebase';

export const environment = {
  production: false,
  firebase: firebaseConfig,
  /** OAuth 2.0 Web client ID (same app as the Cloud Function token exchange). */
  googleOAuthClientId: '',
  /** Local `@paifu/auth-exchange` when Cloud Functions are not deployed (no Blaze billing). */
  authExchangeBaseUrl: 'http://127.0.0.1:8791',
  isGameServerPingEnabled: true,
  gameServerUrl: 'ws://localhost:8080',
  useFunctionsEmulator: false,
  functionsEmulatorHost: 'localhost:5001',
};
