import {
  localGameServerHttpOrigin,
  localGameServerWebSocketOrigin,
} from '@paifu/local-development';
import { firebaseConfig } from './firebase';

export const environment = {
  production: false,
  firebase: firebaseConfig,
  /** Twitch application client ID (public; matches game-server Twitch OAuth app). */
  twitchOAuthClientId: '',
  /** Disabled in UI; server rejects Google exchange. Kept for optional re-enable. */
  googleOAuthClientId: '',
  /** HTTP base URL for `@paifu/game-server` OAuth exchange (`POST /v1/exchange-oauth-sign-in`). */
  authExchangeBaseUrl: localGameServerHttpOrigin,
  isGameServerPingEnabled: true,
  gameServerUrl: localGameServerWebSocketOrigin,
};
