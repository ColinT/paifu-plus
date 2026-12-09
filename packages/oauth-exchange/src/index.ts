export { getFirebaseAuth, initializeFirebaseAdmin } from './initialize-firebase-admin.js';
export { AuthenticationProviderId } from './authentication-provider-id.js';
export { AuthProviderLinkState, buildAuthProviderLinkSlug } from './auth-provider-link-record.js';
export {
  AuthProviderLinkNotFoundError,
  AuthProviderLinkStore,
} from './firestore/auth-provider-link-store.js';
export { UserRecordNotFoundError, UserRecordStore } from './firestore/user-record-store.js';
export { DEFAULT_DISPLAY_NAME, type UserRecord } from './user-record.js';
export { isRedirectUriAllowed } from './redirect-uri.js';
export {
  exchangeOAuthSignIn,
  ExchangeOAuthSignInError,
  type ExchangeOAuthSignInConfiguration,
} from './exchange-oauth-sign-in.js';
export { HttpApiErrorCode } from '@paifu/http';
export {
  EXCHANGE_OAUTH_SIGN_IN_PATH,
  handleExchangeOAuthSignInHttpRequest,
  setOAuthExchangeCorsHeaders,
} from './http-server.js';
