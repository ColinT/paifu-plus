import type { FieldValue } from 'firebase-admin/firestore';
import { AuthenticationProviderId } from './authentication-provider-id';
import type { AuthProviderMetadata } from './auth-provider-metadata';

export const AUTH_PROVIDER_LINKS_COLLECTION = 'authProviderLinks';

export interface AuthProviderLink {
  firebaseUserId: string;
  provider: AuthenticationProviderId;
  externalSubjectId: string;
  providerMetadata: AuthProviderMetadata;
  createdAt: FieldValue;
  updatedAt: FieldValue;
}

export function getAuthProviderLinkDocumentId(
  provider: AuthenticationProviderId,
  externalSubjectId: string,
): string {
  return `${provider}_${externalSubjectId}`;
}
