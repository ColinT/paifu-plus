import { AuthenticationProviderId } from './authentication-provider-id';

/** Provider-specific fields from the last successful OAuth exchange (discriminated by `provider`). */
export interface GoogleAuthProviderMetadata {
  readonly provider: AuthenticationProviderId.Google;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
  hostedDomain: string | null;
  profilePictureUrl: string | null;
}

/** Add TwitchAuthProviderMetadata (etc.) and extend this union. */
export type AuthProviderMetadata = GoogleAuthProviderMetadata;

export interface GoogleIdTokenProfile {
  email?: string;
  name?: string;
  email_verified?: boolean;
  hd?: string;
  picture?: string;
}

export function getGoogleAuthProviderMetadataFromIdToken(
  idTokenProfile: GoogleIdTokenProfile,
): GoogleAuthProviderMetadata {
  return {
    provider: AuthenticationProviderId.Google,
    email: idTokenProfile.email ?? null,
    displayName: idTokenProfile.name ?? null,
    emailVerified: idTokenProfile.email_verified === true,
    hostedDomain: idTokenProfile.hd ?? null,
    profilePictureUrl: idTokenProfile.picture ?? null,
  };
}
