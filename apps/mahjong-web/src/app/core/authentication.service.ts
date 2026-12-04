import { Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  Auth as FirebaseAuthentication,
  type User,
  signInWithCustomToken,
  signOut as firebaseSignOut,
  user,
} from '@angular/fire/auth';
import { isFirebaseConfigured } from '../../environments/firebase';
import { AuthenticationProviderId } from './authentication/authentication-provider-id';
import type { AuthenticationProvider } from './authentication/authentication-provider';
import { AUTHENTICATION_PROVIDERS } from './authentication/authentication-providers.token';
import { GoogleAuthenticationProvider } from './authentication/google-authentication.provider';
import { TwitchAuthenticationProvider } from './authentication/twitch-authentication.provider';
import { consumeOAuthState, createOAuthState } from './authentication/oauth-callback-state';

@Injectable({ providedIn: 'root' })
export class AuthenticationService {
  private readonly firebaseAuthentication = inject(FirebaseAuthentication, { optional: true });
  private readonly providersById: Map<AuthenticationProviderId, AuthenticationProvider>;

  readonly isConfigured = isFirebaseConfigured && Boolean(this.firebaseAuthentication);
  readonly isBusy = signal(false);
  readonly error = signal<string | null>(null);
  readonly user = this.firebaseAuthentication
    ? toSignal(user(this.firebaseAuthentication), { initialValue: null as User | null })
    : signal<User | null>(null);
  readonly userId = computed(() => this.user()?.uid ?? null);

  constructor() {
    const configuredProviders = inject(AUTHENTICATION_PROVIDERS, { optional: true }) ?? [
      inject(TwitchAuthenticationProvider),
      inject(GoogleAuthenticationProvider),
    ];
    this.providersById = new Map(configuredProviders.map((provider) => [provider.id, provider]));
  }

  beginSignIn(providerId: AuthenticationProviderId): void {
    this.error.set(null);
    if (!this.firebaseAuthentication) {
      this.error.set(
        'Firebase web config is not set. Add the SDK snippet from project settings to src/environments/firebase.ts.',
      );
      return;
    }

    try {
      const oauthState = createOAuthState(providerId);
      this.getProvider(providerId).beginSignIn(oauthState);
    } catch (caughtError: unknown) {
      this.error.set(this.getErrorMessage(caughtError));
    }
  }

  async completeSignInFromCallback(
    providerId: AuthenticationProviderId,
    authorizationCode: string,
    state: string,
  ): Promise<void> {
    this.error.set(null);
    this.isBusy.set(true);
    if (!this.firebaseAuthentication) {
      this.error.set('Firebase web config is not set.');
      this.isBusy.set(false);
      return;
    }

    try {
      if (!consumeOAuthState(providerId, state)) {
        throw new Error('Sign-in state mismatch. Start sign-in again from the login page.');
      }
      const customToken =
        await this.getProvider(providerId).exchangeAuthorizationCode(authorizationCode);
      await signInWithCustomToken(this.firebaseAuthentication, customToken);
    } catch (caughtError: unknown) {
      this.error.set(this.getErrorMessage(caughtError));
      throw caughtError;
    } finally {
      this.isBusy.set(false);
    }
  }

  getProviderForCallbackSegment(callbackSegment: string): AuthenticationProvider | undefined {
    return [...this.providersById.values()].find(
      (provider) => provider.callbackSegment === callbackSegment,
    );
  }

  async signOut(): Promise<void> {
    this.error.set(null);
    if (!this.firebaseAuthentication) {
      return;
    }
    await firebaseSignOut(this.firebaseAuthentication);
  }

  private getProvider(providerId: AuthenticationProviderId): AuthenticationProvider {
    const provider = this.providersById.get(providerId);
    if (!provider) {
      throw new Error(`Unknown authentication provider: ${providerId}`);
    }
    return provider;
  }

  private getErrorMessage(caughtError: unknown): string {
    if (typeof caughtError === 'object' && caughtError !== null && 'message' in caughtError) {
      return String((caughtError as { message: unknown }).message);
    }
    return 'Sign-in failed.';
  }
}
