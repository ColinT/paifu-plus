import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import {
  AuthProviderLinkRecordPayload,
  AuthProviderLinkState,
  type AuthProviderLinkProvisioningCreate,
  type AuthProviderLinkRecord,
} from '../auth-provider-link-record.js';

const AUTH_PROVIDER_LINKS_COLLECTION = 'authProviderLinks';

export class AuthProviderLinkNotFoundError extends Error {
  constructor(readonly slug: string) {
    super(`Firestore auth provider link not found for slug ${slug}`);
    this.name = 'AuthProviderLinkNotFoundError';
  }
}

/** Firestore CRUD for `authProviderLinks` (no sign-in orchestration). */
export class AuthProviderLinkStore {
  constructor(private readonly firestore: Firestore = getFirestore()) {}

  private documentReference(slug: string) {
    return this.firestore.collection(AUTH_PROVIDER_LINKS_COLLECTION).doc(slug);
  }

  async get(slug: string): Promise<AuthProviderLinkRecord> {
    const snapshot = await this.documentReference(slug).get();
    if (!snapshot.exists) {
      throw new AuthProviderLinkNotFoundError(slug);
    }
    return AuthProviderLinkRecordPayload.parseFirestore(snapshot.data());
  }

  async createProvisioning(fields: AuthProviderLinkProvisioningCreate): Promise<void> {
    const slug = AuthProviderLinkRecordPayload.slug(fields.provider, fields.externalSubjectId);
    const now = Date.now();
    await this.documentReference(slug).create({
      state: AuthProviderLinkState.Provisioning,
      provider: fields.provider,
      externalSubjectId: fields.externalSubjectId,
      createdAt: now,
      updatedAt: now,
    });
  }

  async markActive(slug: string, firebaseUserId: string): Promise<void> {
    await this.documentReference(slug).update({
      state: AuthProviderLinkState.Active,
      firebaseUserId,
      updatedAt: Date.now(),
    });
  }

  async touchUpdatedAt(slug: string): Promise<void> {
    await this.documentReference(slug).update({
      updatedAt: Date.now(),
    });
  }
}
