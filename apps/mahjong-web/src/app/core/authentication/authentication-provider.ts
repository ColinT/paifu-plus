import { AuthenticationProviderId } from './authentication-provider-id';

/**
 * OAuth2 authorization-code flow: redirect to the provider, then complete on an app-owned callback.
 * CSRF {@link OAuth state} is owned by {@link AuthenticationService}; implementations must not
 * call Firebase Auth sign-in directly.
 */
export interface AuthenticationProvider {
  readonly id: AuthenticationProviderId;

  /** Path segment under `/auth/callback` (e.g. `google`). */
  readonly callbackSegment: string;

  /** Navigate to the provider authorize URL using the server-generated OAuth `state`. */
  beginSignIn(oauthState: string): void;

  /** Exchange the authorization code for a Firebase custom token (CSRF state is the idempotency key). */
  exchangeAuthorizationCode(authorizationCode: string, idempotencyKey: string): Promise<string>;
}
