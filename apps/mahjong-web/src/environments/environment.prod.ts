import { firebaseConfig } from './firebase';

export const environment = {
  production: true,
  firebase: firebaseConfig,
  googleOAuthClientId:
    '196828269258-6aipob17iq8dmlfeue9lvdmagaltfbgl.apps.googleusercontent.com',
  /** HTTPS base URL for production game-server (Cloud Run or similar). */
  authExchangeBaseUrl: '',
  isGameServerPingEnabled: false,
  gameServerUrl: '',
};
