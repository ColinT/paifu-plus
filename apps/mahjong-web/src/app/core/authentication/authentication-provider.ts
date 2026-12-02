import { AuthenticationProviderId } from './authentication-provider-id';

/**
 * OAuth2 authorization-code flow: redirect to the provider, then complete on an app-owned callback.
 * Implementations must not call Firebase Auth sign-in directly; the central {@link AuthenticationService}
 * applies the Firebase custom token returned from the server exchange.
 */
export interface AuthenticationProvider {
  readonly id: AuthenticationProviderId;

  /** Path segment under `/auth/callback` (e.g. `google`). */
  readonly callbackSegment: string;

  /** Build authorization URL, persist CSRF state, and navigate to the provider. */
  beginSignIn(): void;

  /** Validate callback state and exchange the authorization code for a Firebase custom token. */
  exchangeAuthorizationCode(authorizationCode: string, state: string): Promise<string>;
}
