import { AuthenticationProviderId } from './authentication-provider-id';

/**
 * Google link records store only the discriminant. Identity is `externalSubjectId` (`sub`);
 * optional ID token claims are not persisted here (use `users/{uid}` when profile storage is added).
 */
export interface GoogleAuthProviderMetadata {
  readonly provider: AuthenticationProviderId.Google;
}

/** Add TwitchAuthProviderMetadata (etc.) and extend this union. */
export type AuthProviderMetadata = GoogleAuthProviderMetadata;

export function getGoogleAuthProviderMetadata(): GoogleAuthProviderMetadata {
  return { provider: AuthenticationProviderId.Google };
}