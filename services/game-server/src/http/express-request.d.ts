import type { DecodedIdToken } from 'firebase-admin/auth';

declare global {
  namespace Express {
    interface Request {
      /** Set by `requireFirebaseIdToken` after verifying `Authorization: Bearer`. */
      firebaseUser?: DecodedIdToken;
    }
  }
}

export {};
