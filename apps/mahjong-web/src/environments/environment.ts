import {
  localGameServerHttpOrigin,
  localGameServerWebSocketOrigin,
} from '@paifu/local-development';
import { firebaseConfig } from './firebase';

export const environment = {
  production: false,
  firebase: firebaseConfig,
  /** OAuth 2.0 Web client ID (same app as the Cloud Function token exchange). */
  googleOAuthClientId: '196828269258-6aipob17iq8dmlfeue9lvdmagaltfbgl.apps.googleusercontent.com',
  /** HTTP base URL for `@paifu/game-server` OAuth exchange (`POST /v1/exchange-oauth-sign-in`). */
  authExchangeBaseUrl: localGameServerHttpOrigin,
  isGameServerPingEnabled: true,
  gameServerUrl: localGameServerWebSocketOrigin,
};
