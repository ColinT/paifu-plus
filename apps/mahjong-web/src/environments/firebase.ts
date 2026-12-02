/**
 * Public Firebase web app config (safe to commit).
 * Paste the Web app snippet from
 * https://console.firebase.google.com/project/red-dragons-riichi-mahjong/settings/general
 * or: npx firebase-tools apps:sdkconfig WEB --project red-dragons-riichi-mahjong
 */
export const firebaseConfig = {
  apiKey: '',
  authDomain: 'red-dragons-riichi-mahjong.firebaseapp.com',
  projectId: 'red-dragons-riichi-mahjong',
  storageBucket: 'red-dragons-riichi-mahjong.firebasestorage.app',
  messagingSenderId: '',
  appId: '',
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.appId);
