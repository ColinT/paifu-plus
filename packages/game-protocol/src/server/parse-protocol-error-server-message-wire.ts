import { PROTOCOL_ERROR_CODE_VALUES, ProtocolErrorCode } from '../protocol-error-code.js';
import { ServerMessageType, type ProtocolErrorServerMessageWire } from '../message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export function parseProtocolErrorServerMessageWire(
  record: Record<string, unknown>,
): ProtocolErrorServerMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.ProtocolError),
    `ProtocolErrorServerMessage expects wire field "type" to be "${ServerMessageType.ProtocolError}"`,
  );
  return {
    type: wireType,
    code: parseStringFromSetOrThrow(
      record['code'],
      PROTOCOL_ERROR_CODE_VALUES,
      `Protocol error field "code" must be one of: ${[...PROTOCOL_ERROR_CODE_VALUES].join(', ')}`,
    ) as ProtocolErrorCode,
    message: parseStringOrThrow(
      record['message'],
      'Protocol error field "message" must be a string',
    ),
  };
}
