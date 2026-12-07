/** Wire `error` field on JSON error bodies from Paifu HTTP APIs (game-server, OAuth exchange, etc.). */
export enum HttpApiErrorCode {
  Conflict = 'conflict',
  FailedPrecondition = 'failed-precondition',
  Internal = 'internal',
  InvalidArgument = 'invalid-argument',
  MethodNotAllowed = 'method-not-allowed',
  NotFound = 'not-found',
  PermissionDenied = 'permission-denied',
  Unauthenticated = 'unauthenticated',
}
