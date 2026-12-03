/**
 * Public Firebase web app config (safe to commit).
 * Paste the Web app snippet from
 * https://console.firebase.google.com/project/red-dragons-riichi-mahjong/settings/general
 * or: npx firebase-tools apps:sdkconfig WEB --project red-dragons-riichi-mahjong
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyCrWieh6cChyZybia4ee9qxQjUpNU1KEnM',
  authDomain: 'red-dragons-riichi-mahjong.firebaseapp.com',
  projectId: 'red-dragons-riichi-mahjong',
  storageBucket: 'red-dragons-riichi-mahjong.firebasestorage.app',
  messagingSenderId: '196828269258',
  appId: '1:196828269258:web:d61b80b13c81217e814233',
  measurementId: 'G-XE5KR08376',
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.appId);
