import type { Firestore } from 'firebase-admin/firestore';
import * as admin from 'firebase-admin';
import { AuthenticationProviderId } from '../authentication-provider-id.js';
import type { AuthProviderLink } from '../auth-provider-link.js';
import { isFirestoreAlreadyExistsError } from './firestore-error.js';

const AUTH_PROVIDER_LINKS_COLLECTION = 'authProviderLinks';
const CLAIM_RETRY_ATTEMPTS = 15;
const CLAIM_RETRY_DELAY_MS = 200;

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

/** Sole access point for Firestore `authProviderLinks` reads and writes. */
export class AuthProviderLinkStore {
  constructor(private readonly firestore: Firestore = admin.firestore()) {}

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
   * Used to make first-time Google sign-up idempotent under concurrent requests.
   */
  async claim(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
  ): Promise<{ status: 'claimed' } | { status: 'existing'; firebaseUserId: string }> {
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
      await documentReference.create({
        provider,
        externalSubjectId,
        firebaseUserId: '',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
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
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  async set(link: AuthProviderLink): Promise<void> {
    await linkDocumentReference(this.firestore, link.provider, link.externalSubjectId).set(link);
  }

  async update(provider: AuthenticationProviderId, externalSubjectId: string): Promise<void> {
    await linkDocumentReference(this.firestore, provider, externalSubjectId).update({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  private async waitForCompletedClaim(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
  ): Promise<{ status: 'existing'; firebaseUserId: string }> {
    for (let attempt = 0; attempt < CLAIM_RETRY_ATTEMPTS; attempt += 1) {
      const link = await this.get(provider, externalSubjectId);
      if (link?.firebaseUserId) {
        return { status: 'existing', firebaseUserId: link.firebaseUserId };
      }
      await delay(CLAIM_RETRY_DELAY_MS);
    }
    throw new Error('Timed out waiting for auth provider link to be completed.');
  }
}
