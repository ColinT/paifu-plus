import { randomUUID } from 'node:crypto';
import type { FieldValue, Firestore } from 'firebase-admin/firestore';
import * as admin from 'firebase-admin';

const USERS_COLLECTION = 'users';

/** Player-facing identifier for invites, friends, and public profile URLs (not the Firebase Auth uid). */
export interface UserRecord {
  publicPlayerId: string;
  createdAt: FieldValue;
  updatedAt: FieldValue;
}

/** Sole access point for Firestore `users` reads and writes. */
export class UserRecordStore {
  constructor(private readonly firestore: Firestore = admin.firestore()) {}

  private userDocumentReference(firebaseUserId: string) {
    return this.firestore.collection(USERS_COLLECTION).doc(firebaseUserId);
  }

  async findPublicPlayerId(firebaseUserId: string): Promise<string | null> {
    const snapshot = await this.userDocumentReference(firebaseUserId).get();
    if (!snapshot.exists) {
      return null;
    }
    const publicPlayerId = snapshot.data()?.publicPlayerId;
    return typeof publicPlayerId === 'string' ? publicPlayerId : null;
  }

  /** Creates `users/{firebaseUserId}` on first sign-up; idempotent if the document already exists. */
  async ensureUserRecordForNewFirebaseUser(firebaseUserId: string): Promise<string> {
    const documentReference = this.userDocumentReference(firebaseUserId);
    const existing = await documentReference.get();
    if (existing.exists) {
      const publicPlayerId = existing.data()?.publicPlayerId;
      if (typeof publicPlayerId === 'string') {
        return publicPlayerId;
      }
    }

    const publicPlayerId = randomUUID();
    const record: UserRecord = {
      publicPlayerId,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await documentReference.set(record);
    return publicPlayerId;
  }
}
