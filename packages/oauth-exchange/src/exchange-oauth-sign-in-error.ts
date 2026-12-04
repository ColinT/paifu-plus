export enum ExchangeOAuthSignInErrorCode {
  InvalidArgument = 'invalid-argument',
  FailedPrecondition = 'failed-precondition',
  PermissionDenied = 'permission-denied',
  Internal = 'internal',
}

export class ExchangeOAuthSignInError extends Error {
  readonly code: ExchangeOAuthSignInErrorCode;

  constructor(code: ExchangeOAuthSignInErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}
