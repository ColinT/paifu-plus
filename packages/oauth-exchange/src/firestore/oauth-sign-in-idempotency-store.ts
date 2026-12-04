import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { AuthenticationProviderId } from '../authentication-provider-id.js';
import {
  ExchangeOAuthSignInError,
  ExchangeOAuthSignInErrorCode,
} from '../exchange-oauth-sign-in-error.js';
import { parseEpochMillisecondsOrThrow } from '../epoch-milliseconds-parse.js';

const OAUTH_SIGN_IN_IDEMPOTENCY_COLLECTION = 'oauthSignInIdempotency';
/** Reject a second in-flight exchange for the same OAuth `state`. */
const IDEMPOTENCY_LEASE_MS = 60_000;

enum OAuthSignInIdempotencyState {
  InProgress = 'in_progress',
  Succeeded = 'succeeded',
}

type IdempotencyBeginResult =
  { status: 'run' } | { status: 'cached'; customToken: string } | { status: 'duplicate' };

function idempotencyDocumentReference(firestore: Firestore, idempotencyKey: string) {
  return firestore.collection(OAUTH_SIGN_IN_IDEMPOTENCY_COLLECTION).doc(idempotencyKey);
}

function readUpdatedAtEpochMs(value: unknown): number | undefined {
  try {
    return parseEpochMillisecondsOrThrow(value);
  } catch {
    return undefined;
  }
}

function isIdempotencyLeaseExpired(updatedAtMs: number | undefined, now = Date.now()): boolean {
  if (updatedAtMs === undefined) {
    return true;
  }
  return now - updatedAtMs >= IDEMPOTENCY_LEASE_MS;
}

/** One OAuth callback (`state` / CSRF nonce) may exchange at most once; safe retries return the same token. */
export class OAuthSignInIdempotencyStore {
  constructor(private readonly firestore: Firestore = getFirestore()) {}

  async run(
    idempotencyKey: string,
    provider: AuthenticationProviderId,
    exchange: () => Promise<string>,
  ): Promise<string> {
    const begin = await this.begin(idempotencyKey, provider);
    if (begin.status === 'cached') {
      return begin.customToken;
    }
    if (begin.status === 'duplicate') {
      throw new ExchangeOAuthSignInError(
        ExchangeOAuthSignInErrorCode.Conflict,
        'Sign-in is already in progress for this session.',
      );
    }

    const customToken = await exchange();
    await this.markSucceeded(idempotencyKey, customToken);
    return customToken;
  }

  private async begin(
    idempotencyKey: string,
    provider: AuthenticationProviderId,
  ): Promise<IdempotencyBeginResult> {
    const documentReference = idempotencyDocumentReference(this.firestore, idempotencyKey);
    return this.firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(documentReference);
      if (!snapshot.exists) {
        const now = Date.now();
        transaction.create(documentReference, {
          state: OAuthSignInIdempotencyState.InProgress,
          provider,
          createdAt: now,
          updatedAt: now,
        });
        return { status: 'run' as const };
      }

      const data = snapshot.data();
      const state = data?.state;
      const updatedAt = readUpdatedAtEpochMs(data?.updatedAt);

      if (state === OAuthSignInIdempotencyState.Succeeded) {
        const customToken = data?.customToken;
        if (typeof customToken === 'string' && customToken.length > 0) {
          return { status: 'cached' as const, customToken };
        }
      }

      if (
        state === OAuthSignInIdempotencyState.InProgress &&
        !isIdempotencyLeaseExpired(updatedAt)
      ) {
        return { status: 'duplicate' as const };
      }

      transaction.set(documentReference, {
        state: OAuthSignInIdempotencyState.InProgress,
        provider,
        updatedAt: Date.now(),
      });
      return { status: 'run' as const };
    });
  }

  private async markSucceeded(idempotencyKey: string, customToken: string): Promise<void> {
    await idempotencyDocumentReference(this.firestore, idempotencyKey).set({
      state: OAuthSignInIdempotencyState.Succeeded,
      customToken,
      updatedAt: Date.now(),
    });
  }
}
