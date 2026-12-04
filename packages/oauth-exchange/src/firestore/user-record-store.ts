import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { UserRecordPayload, type UserRecord, type UserRecordUpsert } from '../user-record.js';
import { isFirestoreAlreadyExistsError } from './firestore-error.js';

const USERS_COLLECTION = 'users';

/** Sole access point for Firestore `users` reads and writes. */
export class UserRecordStore {
  constructor(private readonly firestore: Firestore = getFirestore()) {}

  private userDocumentReference(firebaseUserId: string) {
    return this.firestore.collection(USERS_COLLECTION).doc(firebaseUserId);
  }

  async get(firebaseUserId: string): Promise<UserRecord | null> {
    const snapshot = await this.userDocumentReference(firebaseUserId).get();
    if (!snapshot.exists) {
      return null;
    }
    return UserRecordPayload.parseFirestoreLenient(snapshot.data());
  }

  /**
   * Creates `users/{firebaseUserId}` from `record` (no-op if the document already exists).
   */
  async upsert(firebaseUserId: string, record: UserRecordUpsert): Promise<void> {
    const documentReference = this.userDocumentReference(firebaseUserId);
    const now = Date.now();
    const document = {
      publicPlayerId: record.publicPlayerId,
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
