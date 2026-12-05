import { ProtocolErrorCode } from '../protocol-error-code.js';
import { ServerMessageType, type ProtocolErrorServerMessageWire } from '../message-types.js';
import {
  createStringSet,
  parseStringFromEnumOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';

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
    code: parseStringFromEnumOrThrow(
      record['code'],
      ProtocolErrorCode,
      `Protocol error field "code" must be one of: ${stringEnumAllowedList(ProtocolErrorCode)}`,
    ),
    message: parseStringOrThrow(
      record['message'],
      'Protocol error field "message" must be a string',
    ),
  };
}
