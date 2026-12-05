import { ProtocolErrorCode } from '../protocol-error-code.js';
import { ServerMessageType } from '../message-types.js';
import {
  createStringSet,
  parseStringFromEnumOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';

export type ProtocolErrorServerMessageWire = {
  readonly type: ServerMessageType.ProtocolError;
  readonly code: ProtocolErrorCode;
  readonly message: string;
};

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
