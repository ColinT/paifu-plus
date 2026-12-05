/** Machine-readable codes on `protocol_error` messages. */
export enum ProtocolErrorCode {
  BadMessage = 'bad_message',
  JoinFailed = 'join_failed',
  Unauthenticated = 'unauthenticated',
  ServiceUnavailable = 'service_unavailable',
}

export const PROTOCOL_ERROR_CODE_VALUES: readonly ProtocolErrorCode[] = [
  ProtocolErrorCode.BadMessage,
  ProtocolErrorCode.JoinFailed,
  ProtocolErrorCode.Unauthenticated,
  ProtocolErrorCode.ServiceUnavailable,
];
