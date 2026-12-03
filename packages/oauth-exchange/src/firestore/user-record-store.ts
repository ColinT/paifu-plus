import { randomUUID } from 'node:crypto';
import type { FieldValue, Firestore } from 'firebase-admin/firestore';
import * as admin from 'firebase-admin';
import { isFirestoreAlreadyExistsError } from './firestore-error.js';

const USERS_COLLECTION = 'users';

/** Player-facing identifier for invites, friends, and public profile URLs (not the Firebase Auth uid). */
export interface UserRecord {
  publicPlayerId: string;
  createdAt: FieldValue;
  updatedAt: FieldValue;
}

function toUserRecord(data: FirebaseFirestore.DocumentData | undefined): UserRecord | null {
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
  constructor(private readonly firestore: Firestore = admin.firestore()) {}

  private userDocumentReference(firebaseUserId: string) {
    return this.firestore.collection(USERS_COLLECTION).doc(firebaseUserId);
  }

  async get(firebaseUserId: string): Promise<UserRecord | null> {
    const snapshot = await this.userDocumentReference(firebaseUserId).get();
    if (!snapshot.exists) {
      return null;
    }
    return toUserRecord(snapshot.data());
  }

  /** Creates `users/{firebaseUserId}`; returns `publicPlayerId` (idempotent under concurrent create). */
  async set(firebaseUserId: string): Promise<string> {
    const documentReference = this.userDocumentReference(firebaseUserId);
    const publicPlayerId = randomUUID();
    const record: UserRecord = {
      publicPlayerId,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    try {
      await documentReference.create(record);
      return publicPlayerId;
    } catch (error: unknown) {
      if (isFirestoreAlreadyExistsError(error)) {
        const existing = await this.get(firebaseUserId);
        if (existing) {
          return existing.publicPlayerId;
        }
      }
      throw error;
    }
  }
}
