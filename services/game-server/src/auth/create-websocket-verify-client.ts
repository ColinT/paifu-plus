import { HttpStatus } from '@paifu/http';
import type { IncomingMessage } from 'node:http';
import { setFirebaseUserForRequest } from './get-firebase-user-for-request.js';
import { getIdTokenFromUpgradeRequest } from './get-id-token-from-upgrade-request.js';
import { verifyFirebaseIdToken } from './verify-firebase-id-token.js';

export interface CreateWebSocketVerifyClientOptions {
  readonly isFirebaseReady: boolean;
}

/** Rejects the upgrade unless a valid Firebase ID token is presented (same token as REST Bearer). */
export function createWebSocketVerifyClient(options: CreateWebSocketVerifyClientOptions) {
  return (
    info: { origin: string; secure: boolean; req: IncomingMessage },
    done: (response: boolean, code?: number, message?: string) => void,
  ) => {
    void verifyClient(info.req, options.isFirebaseReady).then((result) => {
      if (result.ok) {
        done(true);
        return;
      }
      done(false, result.code, result.message);
    });
  };
}

async function verifyClient(
  request: IncomingMessage,
  isFirebaseReady: boolean,
): Promise<{ ok: true } | { ok: false; code: number; message: string }> {
  if (!isFirebaseReady) {
    return {
      ok: false,
      code: HttpStatus.ServiceUnavailable,
      message: 'Service Unavailable',
    };
  }
  const idToken = getIdTokenFromUpgradeRequest(request);
  if (!idToken) {
    return { ok: false, code: HttpStatus.Unauthorized, message: 'Unauthorized' };
  }
  try {
    setFirebaseUserForRequest(request, await verifyFirebaseIdToken(idToken));
    return { ok: true };
  } catch {
    return { ok: false, code: HttpStatus.Unauthorized, message: 'Unauthorized' };
  }
}
