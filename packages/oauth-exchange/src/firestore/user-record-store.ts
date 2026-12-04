import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import type { UserRecord, UserRecordUpsert } from '../user-record.js';
import { isFirestoreAlreadyExistsError } from './firestore-error.js';

const USERS_COLLECTION = 'users';

function parseUserRecord(data: FirebaseFirestore.DocumentData | undefined): UserRecord | null {
  if (!data || typeof data.publicPlayerId !== 'string') {
    return null;
  }
  return {
    publicPlayerId: data.publicPlayerId,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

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
    return parseUserRecord(snapshot.data());
  }

  /**
   * Creates `users/{firebaseUserId}` from `record` (no-op if the document already exists).
   */
  async upsert(firebaseUserId: string, record: UserRecordUpsert): Promise<void> {
    const documentReference = this.userDocumentReference(firebaseUserId);
    const document = {
      publicPlayerId: record.publicPlayerId,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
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
