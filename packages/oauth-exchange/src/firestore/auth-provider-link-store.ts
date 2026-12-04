import { FieldValue, Timestamp, getFirestore, type Firestore } from 'firebase-admin/firestore';
import { AuthenticationProviderId } from '../authentication-provider-id.js';
import type { AuthProviderLink } from '../auth-provider-link.js';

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

/** An unfinished claim older than the lease, or one with no timestamp, can be taken over. */
function isClaimStale(updatedAt: Timestamp | undefined, now = Date.now()): boolean {
  if (!updatedAt) {
    return true;
  }
  return now - updatedAt.toMillis() >= CLAIM_LEASE_MS;
}

function readUpdatedAt(link: AuthProviderLink | null): Timestamp | undefined {
  return link?.updatedAt instanceof Timestamp ? link.updatedAt : undefined;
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
   * Reserves the provider link, or returns the Firebase user already stored on it.
   * Another request's unfinished claim is left alone until the lease expires.
   */
  async claim(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
  ): Promise<ClaimResult> {
    const deadline = Date.now() + CLAIM_LEASE_MS;
    while (true) {
      const outcome = await this.tryClaim(provider, externalSubjectId);
      if (outcome !== 'in-progress') {
        return outcome;
      }
      if (Date.now() >= deadline) {
        throw new Error('Timed out waiting for auth provider link to be completed.');
      }
      await delay(CLAIM_POLL_MS);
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

  private async tryClaim(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
  ): Promise<ClaimResult | 'in-progress'> {
    const documentReference = linkDocumentReference(this.firestore, provider, externalSubjectId);
    return this.firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(documentReference);
      const link = snapshot.exists ? toAuthProviderLink(snapshot.data()) : null;
      if (link?.firebaseUserId) {
        return { status: 'existing' as const, firebaseUserId: link.firebaseUserId };
      }

      if (snapshot.exists && !isClaimStale(readUpdatedAt(link))) {
        return 'in-progress' as const;
      }

      const reservation = {
        provider,
        externalSubjectId,
        firebaseUserId: '',
        updatedAt: FieldValue.serverTimestamp(),
      };
      if (snapshot.exists) {
        transaction.update(documentReference, reservation);
      } else {
        transaction.create(documentReference, {
          ...reservation,
          createdAt: FieldValue.serverTimestamp(),
        });
      }
      return { status: 'claimed' as const };
    });
  }
}
