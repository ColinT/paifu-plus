import { FieldValue, Timestamp } from 'firebase-admin/firestore';

export function parseFieldValueOrTimestampOrThrow(
  value: unknown,
  errorMessage = 'Expected a Firestore Timestamp or FieldValue sentinel',
): FieldValue | Timestamp {
  if (value instanceof Timestamp || value instanceof FieldValue) {
    return value;
  }
  throw new Error(errorMessage);
}
