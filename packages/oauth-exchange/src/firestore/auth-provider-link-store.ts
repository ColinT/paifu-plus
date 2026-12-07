import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import {
  AuthProviderLinkRecordPayload,
  AuthProviderLinkState,
  type AuthProviderLinkProvisioningCreate,
  type AuthProviderLinkRecord,
} from '../auth-provider-link-record.js';
import { AuthProviderLinkNotFoundError } from './auth-provider-link-not-found-error.js';
import type { AuthProviderLinkLookupResult } from './auth-provider-link-lookup-result.js';

const AUTH_PROVIDER_LINKS_COLLECTION = 'authProviderLinks';

/** Firestore CRUD for `authProviderLinks` (no sign-in orchestration). */
export class AuthProviderLinkStore {
  constructor(private readonly firestore: Firestore = getFirestore()) {}

  private documentReference(slug: string) {
    return this.firestore.collection(AUTH_PROVIDER_LINKS_COLLECTION).doc(slug);
  }

  /** Missing documents are normal before first sign-in for a provider subject. */
  async lookup(slug: string): Promise<AuthProviderLinkLookupResult> {
    const snapshot = await this.documentReference(slug).get();
    if (!snapshot.exists) {
      return { ok: false };
    }
    return {
      ok: true,
      record: AuthProviderLinkRecordPayload.parseFirestore(snapshot.data()),
    };
  }

  async get(slug: string): Promise<AuthProviderLinkRecord> {
    const lookup = await this.lookup(slug);
    if (!lookup.ok) {
      throw new AuthProviderLinkNotFoundError(slug);
    }
    return lookup.record;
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
