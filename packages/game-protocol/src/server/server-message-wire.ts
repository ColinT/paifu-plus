import {
  ServerMessageType,
  type HelloServerMessageWire,
  type PongServerMessageWire,
  type RoomStateServerMessageWire,
  type ServerMessage,
} from '../message-types.js';
import {
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringOrThrow,
  parseWireMessageTypeOrThrow,
} from '../parse-utilities.js';

export type {
  ServerMessage as ServerMessageWire,
  HelloServerMessageWire,
  PongServerMessageWire,
  RoomStateServerMessageWire,
};

export function parsePongServerMessageWire(record: Record<string, unknown>): PongServerMessageWire {
  parseWireMessageTypeOrThrow(record, ServerMessageType.Pong, 'PongServerMessage');
  return { type: ServerMessageType.Pong };
}

export function parseHelloServerMessageWire(
  record: Record<string, unknown>,
): HelloServerMessageWire {
  parseWireMessageTypeOrThrow(record, ServerMessageType.Hello, 'HelloServerMessage');
  return {
    type: ServerMessageType.Hello,
    service: parseStringOrThrow(
      record['service'],
      'Hello message field "service" must be a string',
    ),
  };
}

export function parseRoomStateServerMessageWire(
  record: Record<string, unknown>,
): RoomStateServerMessageWire {
  parseWireMessageTypeOrThrow(record, ServerMessageType.RoomState, 'RoomStateServerMessage');
  return {
    type: ServerMessageType.RoomState,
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
  const wireType = parseStringOrThrow(
    record['type'],
    'Server message field "type" must be a string',
  );
  switch (wireType) {
    case ServerMessageType.Pong:
      return parsePongServerMessageWire(record);
    case ServerMessageType.Hello:
      return parseHelloServerMessageWire(record);
    case ServerMessageType.RoomState:
      return parseRoomStateServerMessageWire(record);
    default:
      throw new Error(`Unknown server message type: ${wireType}`);
  }
}
