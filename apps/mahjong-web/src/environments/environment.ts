import {
  localGameServerHttpOrigin,
  localGameServerWebSocketOrigin,
} from '@paifu/local-development';
import { firebaseConfig } from './firebase';

export const environment = {
  production: false,
  firebase: firebaseConfig,
  /** Twitch application client ID (public; matches game-server Twitch OAuth app). */
  twitchOAuthClientId: 'bgmx9xpdonc7r24nqte2kk7qdamkfk',
  /** Disabled in UI; server rejects Google exchange. Same Web client as before Twitch migration. */
  googleOAuthClientId: '196828269258-6aipob17iq8dmlfeue9lvdmagaltfbgl.apps.googleusercontent.com',
  /** HTTP base URL for `@paifu/game-server` OAuth exchange (`POST /v1/exchange-oauth-sign-in`). */
  authExchangeBaseUrl: localGameServerHttpOrigin,
  isGameServerPingEnabled: true,
  gameServerUrl: localGameServerWebSocketOrigin,
};
