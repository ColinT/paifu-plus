import { firebaseConfig } from './firebase';

export const environment = {
  production: true,
  firebase: firebaseConfig,
  twitchOAuthClientId: '',
  googleOAuthClientId: '',
  /** HTTPS base URL for production game-server (Cloud Run or similar). */
  authExchangeBaseUrl: '',
  isGameServerPingEnabled: false,
  gameServerUrl: '',
};
