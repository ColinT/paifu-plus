/** Firestore Admin `create()` when the document already exists (gRPC ALREADY_EXISTS). */
export function isFirestoreAlreadyExistsError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: number }).code === 6
  );
}
