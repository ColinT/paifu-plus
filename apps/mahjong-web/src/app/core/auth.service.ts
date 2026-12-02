import { Injectable, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  Auth,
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
export class AuthService {
  private readonly auth = inject(Auth, { optional: true });

  readonly configured = isFirebaseConfigured && Boolean(this.auth);
  readonly error = signal<string | null>(null);
  readonly user = this.auth
    ? toSignal(user(this.auth), { initialValue: null as User | null })
    : signal<User | null>(null);

  constructor() {
    if (this.auth) {
      void getRedirectResult(this.auth).catch((err: unknown) => {
        this.error.set(this.messageOf(err));
      });
    }
  }

  async signInWithGoogle(): Promise<void> {
    this.error.set(null);
    if (!this.auth) {
      this.error.set(
        'Firebase web config is not set. Add the SDK snippet from project settings to src/environments/firebase.ts.',
      );
      return;
    }
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(this.auth, provider);
    } catch (err: unknown) {
      if (this.codeOf(err) === 'auth/popup-blocked') {
        await signInWithRedirect(this.auth, provider);
        return;
      }
      this.error.set(this.messageOf(err));
    }
  }

  async signOut(): Promise<void> {
    this.error.set(null);
    if (!this.auth) {
      return;
    }
    await firebaseSignOut(this.auth);
  }

  private codeOf(err: unknown): string | undefined {
    return typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : undefined;
  }

  private messageOf(err: unknown): string {
    if (typeof err === 'object' && err !== null && 'message' in err) {
      return String((err as { message: unknown }).message);
    }
    return 'Sign-in failed.';
  }
}
