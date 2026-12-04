import { firebaseConfig } from './firebase';

export const environment = {
  production: true,
  firebase: firebaseConfig,
  twitchOAuthClientId: 'bgmx9xpdonc7r24nqte2kk7qdamkfk',
  /** Retained for re-enable; Google sign-in is disabled in the UI and rejected by the game server. */
  googleOAuthClientId: '196828269258-6aipob17iq8dmlfeue9lvdmagaltfbgl.apps.googleusercontent.com',
  /** HTTPS base URL for production `@paifu/game-server` (Suga). */
  authExchangeBaseUrl: 'https://xpqdy2s7ohn2-production-sy0q4u6q.us-central1.suga.run',
  isGameServerPingEnabled: false,
  gameServerUrl: 'wss://xpqdy2s7ohn2-production-sy0q4u6q.us-central1.suga.run',
};
