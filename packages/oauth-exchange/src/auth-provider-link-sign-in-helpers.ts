import { getAuth } from 'firebase-admin/auth';
import { AuthProviderLinkState, type AuthProviderLinkRecord } from './auth-provider-link-record.js';
import {
  ExchangeOAuthSignInError,
  ExchangeOAuthSignInErrorCode,
} from './exchange-oauth-sign-in-error.js';
import type { AuthProviderLinkStore } from './firestore/auth-provider-link-store.js';

/** Active link → custom token; provisioning → conflict. */
export async function getCustomTokenForAuthProviderLink(
  authProviderLinkStore: AuthProviderLinkStore,
  slug: string,
  existingLink: AuthProviderLinkRecord,
  signInInProgressMessage: string,
): Promise<string> {
  if (existingLink.state === AuthProviderLinkState.Active) {
    await authProviderLinkStore.touchUpdatedAt(slug);
    return getAuth().createCustomToken(existingLink.firebaseUserId);
  }
  throw new ExchangeOAuthSignInError(
    ExchangeOAuthSignInErrorCode.Conflict,
    signInInProgressMessage,
  );
}
