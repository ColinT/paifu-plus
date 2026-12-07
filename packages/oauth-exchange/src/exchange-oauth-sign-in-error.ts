import { HttpApiErrorCode } from '@paifu/http';

export { HttpApiErrorCode } from '@paifu/http';

export class ExchangeOAuthSignInError extends Error {
  readonly code: HttpApiErrorCode;

  constructor(code: HttpApiErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}
