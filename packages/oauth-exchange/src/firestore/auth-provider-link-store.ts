import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import {
  AuthProviderLinkRecordPayload,
  type AuthProviderLinkProvisioningCreate,
  type AuthProviderLinkRecord,
} from '../auth-provider-link-record.js';
import { AuthProviderLinkState } from '../auth-provider-link-state.js';
import { isFirestoreAlreadyExistsError } from './firestore-error.js';

const AUTH_PROVIDER_LINKS_COLLECTION = 'authProviderLinks';

/** Firestore CRUD for `authProviderLinks` (no sign-in orchestration). */
export class AuthProviderLinkStore {
  constructor(private readonly firestore: Firestore = getFirestore()) {}

  private documentReference(slug: string) {
    return this.firestore.collection(AUTH_PROVIDER_LINKS_COLLECTION).doc(slug);
  }

  async get(slug: string): Promise<AuthProviderLinkRecord | null> {
    const snapshot = await this.documentReference(slug).get();
    if (!snapshot.exists) {
      return null;
    }
    return AuthProviderLinkRecordPayload.parseFirestoreLenient(snapshot.data());
  }

  async createProvisioning(fields: AuthProviderLinkProvisioningCreate): Promise<void> {
    const slug = AuthProviderLinkRecordPayload.slug(fields.provider, fields.externalSubjectId);
    await this.documentReference(slug).create({
      state: AuthProviderLinkState.Provisioning,
      provider: fields.provider,
      externalSubjectId: fields.externalSubjectId,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  /** @throws Firestore gRPC ALREADY_EXISTS when the slug is taken. */
  async createProvisioningOrThrow(fields: AuthProviderLinkProvisioningCreate): Promise<void> {
    try {
      await this.createProvisioning(fields);
    } catch (error: unknown) {
      if (isFirestoreAlreadyExistsError(error)) {
        throw error;
      }
      throw error;
    }
  }

  async markActive(slug: string, firebaseUserId: string): Promise<void> {
    await this.documentReference(slug).update({
      state: AuthProviderLinkState.Active,
      firebaseUserId,
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  async touchUpdatedAt(slug: string): Promise<void> {
    await this.documentReference(slug).update({
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
}
