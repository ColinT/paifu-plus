import { Injectable, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  Auth as FirebaseAuthentication,
  type User,
  signInWithCustomToken,
  signOut as firebaseSignOut,
  user,
} from '@angular/fire/auth';
import { environment } from '../../environments/environment';
import { isFirebaseConfigured } from '../../environments/firebase';
import { catchError, from, of, switchMap } from 'rxjs';
import { AuthenticationProviderId } from './authentication/authentication-provider-id';
import type { AuthenticationProvider } from './authentication/authentication-provider';
import { AUTHENTICATION_PROVIDERS } from './authentication/authentication-providers.token';
import { GoogleAuthenticationProvider } from './authentication/google-authentication.provider';
import {
  consumeOAuthState,
  createOAuthState,
  verifyOAuthState,
} from './authentication/oauth-callback-state';
import { SignInPhase } from './authentication/sign-in-phase';
import { TwitchAuthenticationProvider } from './authentication/twitch-authentication.provider';
import { fetchUserRecordDisplayName } from './fetch-user-record-display-name';

@Injectable({ providedIn: 'root' })
export class AuthenticationService {
  private readonly firebaseAuthentication = inject(FirebaseAuthentication, { optional: true });
  private readonly providersById: Map<AuthenticationProviderId, AuthenticationProvider>;

  readonly isConfigured = isFirebaseConfigured && Boolean(this.firebaseAuthentication);
  readonly signInPhase = signal(SignInPhase.Idle);
  readonly isSignInBusy = computed(() => this.signInPhase() !== SignInPhase.Idle);
  readonly error = signal<string | null>(null);
  readonly user = this.firebaseAuthentication
    ? toSignal(user(this.firebaseAuthentication), { initialValue: null as User | null })
    : signal<User | null>(null);
  readonly userId = computed(() => this.user()?.uid ?? null);
  /** Firestore `users.displayName` (not Firebase Auth). */
  readonly userRecordDisplayName = toSignal(
    toObservable(this.user).pipe(
      switchMap((signedInUser) => {
        if (!signedInUser) {
          return of(null as string | null);
        }
        return from(loadUserRecordDisplayName(signedInUser)).pipe(
          catchError(() => of(null as string | null)),
        );
      }),
    ),
    { initialValue: null as string | null },
  );

  constructor() {
    const configuredProviders = inject(AUTHENTICATION_PROVIDERS, { optional: true }) ?? [
      inject(TwitchAuthenticationProvider),
      inject(GoogleAuthenticationProvider),
    ];
    this.providersById = new Map(configuredProviders.map((provider) => [provider.id, provider]));
  }

  beginSignIn(providerId: AuthenticationProviderId): void {
    if (this.signInPhase() !== SignInPhase.Idle) {
      return;
    }
    this.error.set(null);
    if (!this.firebaseAuthentication) {
      this.error.set(
        'Firebase web config is not set. Add the SDK snippet from project settings to src/environments/firebase.ts.',
      );
      return;
    }

    try {
      this.signInPhase.set(SignInPhase.RedirectingToProvider);
      const oauthState = createOAuthState(providerId);
      this.getProvider(providerId).beginSignIn(oauthState);
    } catch (caughtError: unknown) {
      this.signInPhase.set(SignInPhase.Idle);
      this.error.set(this.getErrorMessage(caughtError));
    }
  }

  async completeSignInFromCallback(
    providerId: AuthenticationProviderId,
    authorizationCode: string,
    state: string,
  ): Promise<void> {
    if (this.signInPhase() === SignInPhase.ExchangingCode) {
      return;
    }
    this.error.set(null);
    this.signInPhase.set(SignInPhase.ExchangingCode);
    if (!this.firebaseAuthentication) {
      this.error.set('Firebase web config is not set.');
      this.signInPhase.set(SignInPhase.Idle);
      return;
    }

    try {
      if (!verifyOAuthState(providerId, state)) {
        throw new Error('Sign-in state mismatch. Start sign-in again from the login page.');
      }
      const customToken = await this.getProvider(providerId).exchangeAuthorizationCode(
        authorizationCode,
        state,
      );
      await signInWithCustomToken(this.firebaseAuthentication, customToken);
      consumeOAuthState(providerId, state);
    } catch (caughtError: unknown) {
      this.error.set(this.getErrorMessage(caughtError));
      this.signInPhase.set(SignInPhase.Idle);
      throw caughtError;
    } finally {
      if (this.signInPhase() === SignInPhase.ExchangingCode) {
        this.signInPhase.set(SignInPhase.Idle);
      }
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

async function loadUserRecordDisplayName(signedInUser: User): Promise<string> {
  const idToken = await signedInUser.getIdToken();
  return fetchUserRecordDisplayName(environment.authExchangeBaseUrl, idToken);
}
