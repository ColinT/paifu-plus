import { PROTOCOL_ERROR_CODE_VALUES, ProtocolErrorCode } from '../protocol-error-code.js';
import {
  ServerMessageType,
  type ActionRejectedServerMessageWire,
  type HelloServerMessageWire,
  type PongServerMessageWire,
  type ProtocolErrorServerMessageWire,
  type RoomStateServerMessageWire,
  type ServerMessage,
} from '../message-types.js';
import {
  createStringSet,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
} from '@paifu/parse';

export type {
  ServerMessage as ServerMessageWire,
  HelloServerMessageWire,
  PongServerMessageWire,
  RoomStateServerMessageWire,
};

const SERVER_MESSAGE_TYPE_SET = createStringSet(
  ServerMessageType.Pong,
  ServerMessageType.Hello,
  ServerMessageType.RoomState,
  ServerMessageType.ActionRejected,
  ServerMessageType.ProtocolError,
);

export function parsePongServerMessageWire(record: Record<string, unknown>): PongServerMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.Pong),
    `PongServerMessage expects wire field "type" to be "${ServerMessageType.Pong}"`,
  );
  return { type: wireType };
}

export function parseHelloServerMessageWire(
  record: Record<string, unknown>,
): HelloServerMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.Hello),
    `HelloServerMessage expects wire field "type" to be "${ServerMessageType.Hello}"`,
  );
  return {
    type: wireType,
    service: parseStringOrThrow(
      record['service'],
      'Hello message field "service" must be a string',
    ),
  };
}

export function parseActionRejectedServerMessageWire(
  record: Record<string, unknown>,
): ActionRejectedServerMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.ActionRejected),
    `ActionRejectedServerMessage expects wire field "type" to be "${ServerMessageType.ActionRejected}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(record['roomId'], 'Action rejected field "roomId" must be a string'),
    reason: parseStringOrThrow(record['reason'], 'Action rejected field "reason" must be a string'),
  };
}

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

export function parseRoomStateServerMessageWire(
  record: Record<string, unknown>,
): RoomStateServerMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.RoomState),
    `RoomStateServerMessage expects wire field "type" to be "${ServerMessageType.RoomState}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Room state message field "roomId" must be a string',
    ),
    revision: parseNumberOrThrow(
      record['revision'],
      'Room state message field "revision" must be a number',
    ),
  };
}

export function parseServerMessageWire(raw: unknown): ServerMessage {
  const record = parseRecordOrThrow(raw, 'Server message must be a JSON object');
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    SERVER_MESSAGE_TYPE_SET,
    'Server message field "type" must be a known message type',
  );
  switch (wireType) {
    case ServerMessageType.Pong:
      return parsePongServerMessageWire(record);
    case ServerMessageType.Hello:
      return parseHelloServerMessageWire(record);
    case ServerMessageType.RoomState:
      return parseRoomStateServerMessageWire(record);
    case ServerMessageType.ActionRejected:
      return parseActionRejectedServerMessageWire(record);
    case ServerMessageType.ProtocolError:
      return parseProtocolErrorServerMessageWire(record);
    default:
      throw new Error(`Unknown server message type: ${wireType}`);
  }
}
