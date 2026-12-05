import type { DecodedIdToken } from 'firebase-admin/auth';

declare module 'http' {
  interface IncomingMessage {
    /** Set when the WebSocket upgrade passes Firebase ID token verification. */
    firebaseUser?: DecodedIdToken;
  }
}

export {};
