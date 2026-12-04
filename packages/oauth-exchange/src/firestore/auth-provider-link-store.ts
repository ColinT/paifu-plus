import { FieldValue, Timestamp, getFirestore, type Firestore } from 'firebase-admin/firestore';
import { AuthenticationProviderId } from '../authentication-provider-id.js';
import { AuthProviderLinkState } from '../auth-provider-link-state.js';
import { type AuthProviderLinkDocument, buildAuthProviderLinkSlug } from '../auth-provider-link.js';

const AUTH_PROVIDER_LINKS_COLLECTION = 'authProviderLinks';
const PROVISIONING_WAIT_MS = 15_000;
const PROVISIONING_POLL_MS = 200;

type ProvisionResult =
  | { status: 'existing'; firebaseUserId: string }
  | { status: 'provision' };

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function linkDocumentReference(
  firestore: Firestore,
  provider: AuthenticationProviderId,
  externalSubjectId: string,
) {
  return firestore
    .collection(AUTH_PROVIDER_LINKS_COLLECTION)
    .doc(buildAuthProviderLinkSlug(provider, externalSubjectId));
}

function readTimestamp(value: unknown): Timestamp | undefined {
  return value instanceof Timestamp ? value : undefined;
}

function parseAuthProviderLinkDocument(
  data: FirebaseFirestore.DocumentData | undefined,
): AuthProviderLinkDocument | null {
  if (!data || typeof data.externalSubjectId !== 'string') {
    return null;
  }

  const provider = data.provider as AuthenticationProviderId;
  const createdAt = data.createdAt;
  const updatedAt = data.updatedAt;

  if (data.state === AuthProviderLinkState.Active) {
    if (typeof data.firebaseUserId !== 'string' || !data.firebaseUserId) {
      return null;
    }
    return {
      state: AuthProviderLinkState.Active,
      provider,
      externalSubjectId: data.externalSubjectId,
      firebaseUserId: data.firebaseUserId,
      createdAt,
      updatedAt,
    };
  }

  if (data.state === AuthProviderLinkState.Provisioning) {
    return {
      state: AuthProviderLinkState.Provisioning,
      provider,
      externalSubjectId: data.externalSubjectId,
      createdAt,
      updatedAt,
    };
  }

  // Legacy rows written before `state` existed.
  if (typeof data.firebaseUserId === 'string' && data.firebaseUserId) {
    return {
      state: AuthProviderLinkState.Active,
      provider,
      externalSubjectId: data.externalSubjectId,
      firebaseUserId: data.firebaseUserId,
      createdAt,
      updatedAt,
    };
  }

  return {
    state: AuthProviderLinkState.Provisioning,
    provider,
    externalSubjectId: data.externalSubjectId,
    createdAt,
    updatedAt,
  };
}

function isProvisioningStale(updatedAt: Timestamp | undefined, now = Date.now()): boolean {
  if (!updatedAt) {
    return true;
  }
  return now - updatedAt.toMillis() >= PROVISIONING_WAIT_MS;
}

/** Sole access point for Firestore `authProviderLinks` reads and writes. */
export class AuthProviderLinkStore {
  constructor(private readonly firestore: Firestore = getFirestore()) {}

  async get(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
  ): Promise<AuthProviderLinkDocument | null> {
    const snapshot = await linkDocumentReference(this.firestore, provider, externalSubjectId).get();
    if (!snapshot.exists) {
      return null;
    }
    return parseAuthProviderLinkDocument(snapshot.data());
  }

  /**
   * Returns a stable Firebase user id for this provider account, creating Auth + link on first sign-in.
   */
  async resolveFirebaseUserId(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
    createFirebaseUser: () => Promise<string>,
  ): Promise<string> {
    const deadline = Date.now() + PROVISIONING_WAIT_MS;
    while (true) {
      const step = await this.tryBeginProvisioning(provider, externalSubjectId);
      if (step === 'wait') {
        if (Date.now() >= deadline) {
          throw new Error('Timed out waiting for auth provider link to be completed.');
        }
        await delay(PROVISIONING_POLL_MS);
        continue;
      }

      if (step.status === 'existing') {
        await this.touch(provider, externalSubjectId);
        return step.firebaseUserId;
      }

      const firebaseUserId = await createFirebaseUser();
      await this.activate(provider, externalSubjectId, firebaseUserId);
      return firebaseUserId;
    }
  }

  private async tryBeginProvisioning(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
  ): Promise<ProvisionResult | 'wait'> {
    const documentReference = linkDocumentReference(this.firestore, provider, externalSubjectId);
    return this.firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(documentReference);
      const link = snapshot.exists ? parseAuthProviderLinkDocument(snapshot.data()) : null;

      if (link?.state === AuthProviderLinkState.Active) {
        return { status: 'existing' as const, firebaseUserId: link.firebaseUserId };
      }

      if (link?.state === AuthProviderLinkState.Provisioning) {
        if (!isProvisioningStale(readTimestamp(link.updatedAt))) {
          return 'wait' as const;
        }
      }

      const timestamps = {
        updatedAt: FieldValue.serverTimestamp(),
      };
      if (snapshot.exists) {
        transaction.update(documentReference, {
          state: AuthProviderLinkState.Provisioning,
          provider,
          externalSubjectId,
          ...timestamps,
        });
      } else {
        transaction.create(documentReference, {
          state: AuthProviderLinkState.Provisioning,
          provider,
          externalSubjectId,
          createdAt: FieldValue.serverTimestamp(),
          ...timestamps,
        });
      }
      return { status: 'provision' as const };
    });
  }

  private async activate(
    provider: AuthenticationProviderId,
    externalSubjectId: string,
    firebaseUserId: string,
  ): Promise<void> {
    await linkDocumentReference(this.firestore, provider, externalSubjectId).update({
      state: AuthProviderLinkState.Active,
      firebaseUserId,
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  private async touch(provider: AuthenticationProviderId, externalSubjectId: string): Promise<void> {
    await linkDocumentReference(this.firestore, provider, externalSubjectId).update({
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
}