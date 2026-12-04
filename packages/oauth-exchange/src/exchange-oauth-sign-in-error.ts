export type ExchangeOAuthSignInErrorCode =
  'invalid-argument' | 'failed-precondition' | 'permission-denied' | 'internal';

export class ExchangeOAuthSignInError extends Error {
  readonly code: ExchangeOAuthSignInErrorCode;

  constructor(code: ExchangeOAuthSignInErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}
