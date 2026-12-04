import type { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { AuthenticationProviderId } from './authentication-provider-id.js';
import { AuthProviderLinkState } from './auth-provider-link-state.js';

/** Firestore document id for `authProviderLinks` (one row per provider account). */
export function buildAuthProviderLinkSlug(
  provider: AuthenticationProviderId,
  externalSubjectId: string,
): string {
  return `${provider}_${externalSubjectId}`;
}

interface AuthProviderLinkBase {
  provider: AuthenticationProviderId;
  externalSubjectId: string;
  createdAt: FieldValue | Timestamp;
  updatedAt: FieldValue | Timestamp;
}

/** First sign-in reserved the slug; Firebase user is not linked yet. */
export interface AuthProviderLinkProvisioning extends AuthProviderLinkBase {
  state: AuthProviderLinkState.Provisioning;
}

/** Provider account is linked to a Firebase Auth user. */
export interface AuthProviderLinkActive extends AuthProviderLinkBase {
  state: AuthProviderLinkState.Active;
  firebaseUserId: string;
}

export type AuthProviderLinkDocument = AuthProviderLinkProvisioning | AuthProviderLinkActive;