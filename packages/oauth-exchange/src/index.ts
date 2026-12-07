export { AuthenticationProviderId } from './authentication-provider-id.js';
export { AuthProviderLinkState, buildAuthProviderLinkSlug } from './auth-provider-link-record.js';
export { AuthProviderLinkNotFoundError } from './firestore/auth-provider-link-not-found-error.js';
export { AuthProviderLinkStore } from './firestore/auth-provider-link-store.js';
export { UserRecordNotFoundError } from './firestore/user-record-not-found-error.js';
export { UserRecordStore } from './firestore/user-record-store.js';
export { DEFAULT_DISPLAY_NAME, type UserRecord } from './user-record.js';
export { isRedirectUriAllowed } from './redirect-uri.js';
export {
  exchangeOAuthSignIn,
  ExchangeOAuthSignInError,
  ExchangeOAuthSignInErrorCode,
  type ExchangeOAuthSignInConfiguration,
} from './exchange-oauth-sign-in.js';
export {
  EXCHANGE_OAUTH_SIGN_IN_PATH,
  handleExchangeOAuthSignInHttpRequest,
  setOAuthExchangeCorsHeaders,
} from './http-server.js';
