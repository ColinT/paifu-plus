import type { FieldValue } from 'firebase-admin/firestore';
import { AuthenticationProviderId } from './authentication-provider-id.js';

/** Stored document shape for `authProviderLinks` (see `AuthProviderLinkStore`). */
export interface AuthProviderLink {
  firebaseUserId: string;
  provider: AuthenticationProviderId;
  externalSubjectId: string;
  createdAt: FieldValue;
  updatedAt: FieldValue;
}
