import { AuthenticationProviderId } from './authentication-provider-id.js';

/** Firestore document id for `authProviderLinks` (one row per provider account). */
export function buildAuthProviderLinkSlug(
  provider: AuthenticationProviderId,
  externalSubjectId: string,
): string {
  return `${provider}_${externalSubjectId}`;
}
