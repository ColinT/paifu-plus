import type { DecodedIdToken } from 'firebase-admin/auth';
import type { IncomingMessage } from 'node:http';
import type { Request } from 'express';

const firebaseUserByRequest = new WeakMap<IncomingMessage, DecodedIdToken>();

/** Attach verified Firebase user to a request without mutating Node's `IncomingMessage` shape. */
export function setFirebaseUserForRequest(
  request: IncomingMessage,
  firebaseUser: DecodedIdToken,
): void {
  firebaseUserByRequest.set(request, firebaseUser);
}

export function getFirebaseUserForRequest(request: IncomingMessage): DecodedIdToken | undefined {
  return firebaseUserByRequest.get(request);
}

/** Express `Request` extends `IncomingMessage`; use after `requireFirebaseIdToken`. */
export function getFirebaseUserForExpressRequest(request: Request): DecodedIdToken | undefined {
  return firebaseUserByRequest.get(request);
}
