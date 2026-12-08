import { HttpStatus } from '@paifu/http';
import type { IncomingMessage } from 'node:http';

export interface CreateWebSocketVerifyClientOptions {
  readonly isFirebaseReady: boolean;
}

/** Allows the HTTP upgrade; Firebase ID tokens are verified on the first `authenticate` message. */
export function createWebSocketVerifyClient(options: CreateWebSocketVerifyClientOptions) {
  return function verifyWebSocketClient(
    _info: { origin: string; secure: boolean; req: IncomingMessage },
    done: (response: boolean, code?: number, message?: string) => void,
  ): void {
    if (!options.isFirebaseReady) {
      done(false, HttpStatus.ServiceUnavailable, 'Service Unavailable');
      return;
    }
    done(true);
  };
}
