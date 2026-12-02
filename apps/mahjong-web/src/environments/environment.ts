import { firebaseConfig } from './firebase';

export const environment = {
  production: false,
  firebase: firebaseConfig,
  isGameServerPingEnabled: true,
  gameServerUrl: 'ws://localhost:8080',
};
