import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { PublicUserIdService } from '../public-user-id-service.js';
import { DEFAULT_DISPLAY_NAME, UserRecordPayload, type UserRecord } from '../user-record.js';
import { isFirestoreAlreadyExistsError } from './firestore-error.js';

const USERS_COLLECTION = 'users';

export class UserRecordNotFoundError extends Error {
  constructor(readonly firebaseUserId: string) {
    super(`Firestore user record not found for uid ${firebaseUserId}`);
    this.name = 'UserRecordNotFoundError';
  }
}

/** Sole access point for Firestore `users` reads and writes. */
export class UserRecordStore {
  private static instance: UserRecordStore | undefined;

  static getInstance(): UserRecordStore {
    UserRecordStore.instance ??= new UserRecordStore();
    return UserRecordStore.instance;
  }

  private constructor(
    private readonly publicUserIdService = new PublicUserIdService(),
    private readonly firestore: Firestore = getFirestore(),
  ) {}

  private userDocumentReference(firebaseUserId: string) {
    return this.firestore.collection(USERS_COLLECTION).doc(firebaseUserId);
  }

  async get(firebaseUserId: string): Promise<UserRecord> {
    const snapshot = await this.userDocumentReference(firebaseUserId).get();
    if (!snapshot.exists) {
      throw new UserRecordNotFoundError(firebaseUserId);
    }
    return UserRecordPayload.parseFirestore(snapshot.data(), this.publicUserIdService);
  }

  /** Creates `users/{firebaseUserId}` (no-op if the document already exists). */
  async upsert(firebaseUserId: string): Promise<void> {
    const documentReference = this.userDocumentReference(firebaseUserId);
    const now = Date.now();
    const document = {
      publicUserId: this.publicUserIdService.createPublicUserId(),
      displayName: DEFAULT_DISPLAY_NAME,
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
