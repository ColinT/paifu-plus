import { Injectable, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  Auth as FirebaseAuthentication,
  GoogleAuthProvider,
  type User,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  user,
} from '@angular/fire/auth';
import { isFirebaseConfigured } from '../../environments/firebase';

@Injectable({ providedIn: 'root' })
export class AuthenticationService {
  private readonly firebaseAuthentication = inject(FirebaseAuthentication, { optional: true });

  readonly configured = isFirebaseConfigured && Boolean(this.firebaseAuthentication);
  readonly error = signal<string | null>(null);
  readonly user = this.firebaseAuthentication
    ? toSignal(user(this.firebaseAuthentication), { initialValue: null as User | null })
    : signal<User | null>(null);

  constructor() {
    if (this.firebaseAuthentication) {
      void getRedirectResult(this.firebaseAuthentication).catch((caughtError: unknown) => {
        this.error.set(this.errorMessageFrom(caughtError));
      });
    }
  }

  async signInWithGoogle(): Promise<void> {
    this.error.set(null);
    if (!this.firebaseAuthentication) {
      this.error.set(
        'Firebase web config is not set. Add the SDK snippet from project settings to src/environments/firebase.ts.',
      );
      return;
    }
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(this.firebaseAuthentication, provider);
    } catch (caughtError: unknown) {
      if (this.errorCodeFrom(caughtError) === 'auth/popup-blocked') {
        await signInWithRedirect(this.firebaseAuthentication, provider);
        return;
      }
      this.error.set(this.errorMessageFrom(caughtError));
    }
  }

  async signOut(): Promise<void> {
    this.error.set(null);
    if (!this.firebaseAuthentication) {
      return;
    }
    await firebaseSignOut(this.firebaseAuthentication);
  }

  private errorCodeFrom(caughtError: unknown): string | undefined {
    return typeof caughtError === 'object' && caughtError !== null && 'code' in caughtError
      ? String((caughtError as { code: unknown }).code)
      : undefined;
  }

  private errorMessageFrom(caughtError: unknown): string {
    if (typeof caughtError === 'object' && caughtError !== null && 'message' in caughtError) {
      return String((caughtError as { message: unknown }).message);
    }
    return 'Sign-in failed.';
  }
}
