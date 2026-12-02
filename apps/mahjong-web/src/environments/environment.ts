import { firebaseConfig } from './firebase';

export const environment = {
  production: false,
  firebase: firebaseConfig,
  /** OAuth 2.0 Web client ID (same app as the Cloud Function token exchange). */
  googleOAuthClientId: '',
  isGameServerPingEnabled: true,
  gameServerUrl: 'ws://localhost:8080',
  useFunctionsEmulator: false,
  functionsEmulatorHost: 'localhost:5001',
};
