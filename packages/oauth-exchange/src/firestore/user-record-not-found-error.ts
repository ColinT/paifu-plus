export class UserRecordNotFoundError extends Error {
  constructor(readonly firebaseUserId: string) {
    super(`Firestore user record not found for uid ${firebaseUserId}`);
    this.name = 'UserRecordNotFoundError';
  }
}
