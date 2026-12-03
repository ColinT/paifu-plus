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

function toAuthProviderLink(
  data: FirebaseFirestore.DocumentData | undefined,
): AuthProviderLink | null {
  if (!data) {
    return null;
  }
  const firebaseUserId = data.firebaseUserId;
  const provider = data.provider;
  const externalSubjectId = data.externalSubjectId;
  if (typeof firebaseUserId !== 'string' || typeof externalSubjectId !== 'string') {
    return null;
  }
  return {
    firebaseUserId,
    provider: provider as AuthenticationProviderId,
    externalSubjectId,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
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

  async set(link: AuthProviderLink): Promise<void> {
    await linkDocumentReference(this.firestore, link.provider, link.externalSubjectId).set(link);
  }

  async update(provider: AuthenticationProviderId, externalSubjectId: string): Promise<void> {
    await linkDocumentReference(this.firestore, provider, externalSubjectId).update({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }
}
