/** OAuth2 CSRF `state` helpers — used only by {@link AuthenticationService}. */
const OAUTH_STATE_STORAGE_PREFIX = 'mahjong.oauth.state.';

export function createOAuthState(providerId: string): string {
  const state =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  sessionStorage.setItem(getOAuthStateStorageKey(providerId), state);
  return state;
}

export function consumeOAuthState(providerId: string, receivedState: string): boolean {
  const storageKey = getOAuthStateStorageKey(providerId);
  const expectedState = sessionStorage.getItem(storageKey);
  sessionStorage.removeItem(storageKey);
  return Boolean(expectedState && expectedState === receivedState);
}

export function getOAuthCallbackUrl(callbackSegment: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/auth/callback/${callbackSegment}`;
}

function getOAuthStateStorageKey(providerId: string): string {
  return `${OAUTH_STATE_STORAGE_PREFIX}${providerId}`;
}
