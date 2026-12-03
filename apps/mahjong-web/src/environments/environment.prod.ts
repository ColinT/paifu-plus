import { firebaseConfig } from './firebase';

export const environment = {
  production: true,
  firebase: firebaseConfig,
  googleOAuthClientId: '',
  authExchangeBaseUrl: '',
  isGameServerPingEnabled: false,
  gameServerUrl: '',
  useFunctionsEmulator: false,
  functionsEmulatorHost: '',
};
