import { v4 as createRandomUuid } from 'uuid';

/** OAuth2 CSRF `state` helpers — used only by {@link AuthenticationService}. */
const OAUTH_STATE_STORAGE_PREFIX = 'mahjong.oauth.state.';

export function createOAuthState(providerId: string): string {
  const state = createRandomUuid();
  sessionStorage.setItem(getOAuthStateStorageKey(providerId), state);
  return state;
}

export function verifyOAuthState(providerId: string, receivedState: string): boolean {
  const expectedState = sessionStorage.getItem(getOAuthStateStorageKey(providerId));
  return Boolean(expectedState && expectedState === receivedState);
}

export function consumeOAuthState(providerId: string, receivedState: string): boolean {
  if (!verifyOAuthState(providerId, receivedState)) {
    return false;
  }
  sessionStorage.removeItem(getOAuthStateStorageKey(providerId));
  return true;
}

export function getOAuthCallbackUrl(callbackSegment: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/auth/callback/${callbackSegment}`;
}

function getOAuthStateStorageKey(providerId: string): string {
  return `${OAUTH_STATE_STORAGE_PREFIX}${providerId}`;
}
