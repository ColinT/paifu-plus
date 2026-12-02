import { firebaseConfig } from './firebase';

export const environment = {
  production: false,
  firebase: firebaseConfig,
  gameServerPing: true,
  gameServerUrl: 'ws://localhost:8080',
};
