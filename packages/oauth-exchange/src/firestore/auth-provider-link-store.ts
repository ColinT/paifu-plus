import type { Firestore } from 'firebase-admin/firestore';
import * as admin from 'firebase-admin';
import { AuthenticationProviderId } from '../authentication-provider-id';
import type { AuthProviderLink } from '../auth-provider-link';

const AUTH_PROVIDER_LINKS_COLLECTION = 'authProviderLinks';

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

/** Sole access point for Firestore `authProviderLinks` reads and writes. */
export class AuthProviderLinkStore {
  constructor(private readonly firestore: Firestore = admin.firestore()) {}

  async findFirebaseUserIdForProviderSubject(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
  ): Promise<string | null> {
    const snapshot = await linkDocumentReference(this.firestore, provider, externalSubjectId).get();
    if (!snapshot.exists) {
      return null;
    }
    const firebaseUserId = snapshot.data()?.firebaseUserId;
    return typeof firebaseUserId === 'string' ? firebaseUserId : null;
  }

  async touchProviderLink(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
  ): Promise<void> {
    await linkDocumentReference(this.firestore, provider, externalSubjectId).update({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  async createProviderLink(link: AuthProviderLink): Promise<void> {
    await linkDocumentReference(this.firestore, link.provider, link.externalSubjectId).set(link);
  }
}
