import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import { AuthenticationProviderId } from '../authentication-provider-id.js';
import type { AuthProviderLink } from '../auth-provider-link.js';
import { isFirestoreAlreadyExistsError } from './firestore-error.js';

const AUTH_PROVIDER_LINKS_COLLECTION = 'authProviderLinks';
/** How long an incomplete claim is left for the request that created it. */
const CLAIM_LEASE_MS = 15_000;
const CLAIM_POLL_MS = 200;

type ClaimResult = { status: 'claimed' } | { status: 'existing'; firebaseUserId: string };

function getAuthProviderLinkDocumentId(
  provider: AuthenticationProviderId,
  externalSubjectId: string,
): string {
  return `${provider}_${externalSubjectId}`;
}

function linkDocumentReference(
  firestore: Firestore,
  provider: AuthenticationProviderId,
  externalSubjectId: string,
) {
  const documentId = getAuthProviderLinkDocumentId(provider, externalSubjectId);
  return firestore.collection(AUTH_PROVIDER_LINKS_COLLECTION).doc(documentId);
}

function toAuthProviderLink(
  data: FirebaseFirestore.DocumentData | undefined,
): AuthProviderLink | null {
  if (!data) {
    return null;
  }
  const firebaseUserId = data.firebaseUserId;
  const provider = data.provider;
  const externalSubjectId = data.externalSubjectId;
  if (typeof externalSubjectId !== 'string') {
    return null;
  }
  return {
    firebaseUserId: typeof firebaseUserId === 'string' ? firebaseUserId : '',
    provider: provider as AuthenticationProviderId,
    externalSubjectId,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function claimUpdatedAtMillis(updatedAt: unknown): number | null {
  if (
    typeof updatedAt === 'object' &&
    updatedAt !== null &&
    'toMillis' in updatedAt &&
    typeof updatedAt.toMillis === 'function'
  ) {
    return updatedAt.toMillis();
  }
  return null;
}

/** An incomplete claim with no timestamp, or one older than the lease, can be taken over. */
function isIncompleteClaimStale(updatedAt: unknown, now = Date.now()): boolean {
  const updatedAtMillis = claimUpdatedAtMillis(updatedAt);
  if (updatedAtMillis === null) {
    return true;
  }
  return now - updatedAtMillis >= CLAIM_LEASE_MS;
}

function incompleteClaimDocument(
  provider: AuthenticationProviderId,
  externalSubjectId: string,
) {
  return {
    provider,
    externalSubjectId,
    firebaseUserId: '',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };
}

/** Sole access point for Firestore `authProviderLinks` reads and writes. */
export class AuthProviderLinkStore {
  constructor(private readonly firestore: Firestore = getFirestore()) {}

  async get(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
  ): Promise<AuthProviderLink | null> {
    const snapshot = await linkDocumentReference(this.firestore, provider, externalSubjectId).get();
    if (!snapshot.exists) {
      return null;
    }
    return toAuthProviderLink(snapshot.data());
  }

  /**
   * Reserves a provider link doc (create) or returns an existing `firebaseUserId`.
   * A claim left unfinished after the lease (for example a failed `createUser`) is taken over.
   */
  async claim(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
  ): Promise<ClaimResult> {
    const documentReference = linkDocumentReference(this.firestore, provider, externalSubjectId);

    const existingSnapshot = await documentReference.get();
    if (existingSnapshot.exists) {
      const existingUserId = toAuthProviderLink(existingSnapshot.data())?.firebaseUserId;
      if (existingUserId) {
        return { status: 'existing', firebaseUserId: existingUserId };
      }
      return this.waitForCompletedClaim(provider, externalSubjectId);
    }

    try {
      await documentReference.create(incompleteClaimDocument(provider, externalSubjectId));
      return { status: 'claimed' };
    } catch (error: unknown) {
      if (isFirestoreAlreadyExistsError(error)) {
        return this.waitForCompletedClaim(provider, externalSubjectId);
      }
      throw error;
    }
  }

  async complete(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
    firebaseUserId: string,
  ): Promise<void> {
    await linkDocumentReference(this.firestore, provider, externalSubjectId).update({
      firebaseUserId,
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  async set(link: AuthProviderLink): Promise<void> {
    await linkDocumentReference(this.firestore, link.provider, link.externalSubjectId).set(link);
  }

  async update(provider: AuthenticationProviderId, externalSubjectId: string): Promise<void> {
    await linkDocumentReference(this.firestore, provider, externalSubjectId).update({
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  private async waitForCompletedClaim(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
  ): Promise<ClaimResult> {
    const deadline = Date.now() + CLAIM_LEASE_MS;
    while (Date.now() < deadline) {
      const outcome = await this.resolveIncompleteClaim(provider, externalSubjectId);
      if (outcome.status !== 'pending') {
        return outcome;
      }
      await delay(CLAIM_POLL_MS);
    }

    const outcome = await this.resolveIncompleteClaim(provider, externalSubjectId);
    if (outcome.status !== 'pending') {
      return outcome;
    }
    throw new Error('Timed out waiting for auth provider link to be completed.');
  }

  /**
   * Completes the race for an unfinished link. A fresh empty claim stays with its owner (`pending`).
   * A stale empty claim is renewed and returned to the caller to finish.
   */
  private async resolveIncompleteClaim(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
  ): Promise<ClaimResult | { status: 'pending' }> {
    const documentReference = linkDocumentReference(this.firestore, provider, externalSubjectId);
    return this.firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(documentReference);
      if (!snapshot.exists) {
        transaction.create(
          documentReference,
          incompleteClaimDocument(provider, externalSubjectId),
        );
        return { status: 'claimed' as const };
      }

      const link = toAuthProviderLink(snapshot.data());
      if (link?.firebaseUserId) {
        return { status: 'existing' as const, firebaseUserId: link.firebaseUserId };
      }
      if (!isIncompleteClaimStale(link?.updatedAt)) {
        return { status: 'pending' as const };
      }

      transaction.update(documentReference, {
        updatedAt: FieldValue.serverTimestamp(),
      });
      return { status: 'claimed' as const };
    });
  }
}
