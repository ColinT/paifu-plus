export { AuthenticationProviderId } from './authentication-provider-id';
export { type AuthProviderLink } from './auth-provider-link';
export { AuthProviderLinkStore } from './firestore/auth-provider-link-store';
export { UserRecordStore, type UserRecord } from './firestore/user-record-store';
export { isRedirectUriAllowed } from './redirect-uri';
export {
  exchangeOAuthSignIn,
  ExchangeOAuthSignInError,
  type ExchangeOAuthSignInConfiguration,
  type ExchangeOAuthSignInRequest,
} from './exchange-oauth-sign-in';
export {
  EXCHANGE_OAUTH_SIGN_IN_PATH,
  handleExchangeOAuthSignInHttpRequest,
  setOAuthExchangeCorsHeaders,
} from './http-server';
