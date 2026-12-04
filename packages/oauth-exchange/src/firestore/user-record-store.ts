import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import type { PublicUserIdService } from '../public-user-id-service.js';
import { UserRecordPayload, type UserRecord } from '../user-record.js';
import { isFirestoreAlreadyExistsError } from './firestore-error.js';

const USERS_COLLECTION = 'users';

/** Sole access point for Firestore `users` reads and writes. */
export class UserRecordStore {
  constructor(
    private readonly publicUserIdService: PublicUserIdService,
    private readonly firestore: Firestore = getFirestore(),
  ) {}

  private userDocumentReference(firebaseUserId: string) {
    return this.firestore.collection(USERS_COLLECTION).doc(firebaseUserId);
  }

  async get(firebaseUserId: string): Promise<UserRecord | null> {
    const snapshot = await this.userDocumentReference(firebaseUserId).get();
    if (!snapshot.exists) {
      return null;
    }
    return UserRecordPayload.parseFirestore(
      snapshot.data(),
      firebaseUserId,
      this.publicUserIdService,
    );
  }

  /** Creates `users/{firebaseUserId}` (no-op if the document already exists). */
  async upsert(firebaseUserId: string): Promise<void> {
    const documentReference = this.userDocumentReference(firebaseUserId);
    const now = Date.now();
    const document = {
      publicUserId: this.publicUserIdService.getPublicUserId(firebaseUserId),
      createdAt: now,
      updatedAt: now,
    };

    try {
      await documentReference.create(document);
    } catch (error: unknown) {
      if (isFirestoreAlreadyExistsError(error)) {
        return;
      }
      throw error;
    }
  }
}
