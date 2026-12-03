import {
  ServerMessageType,
  type HelloServerMessageWire,
  type PongServerMessageWire,
  type RoomStateServerMessageWire,
  type ServerMessage,
} from '../message-types.js';
import {
  createStringSet,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
} from '../parse-utilities.js';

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
    default:
      throw new Error(`Unknown server message type: ${wireType}`);
  }
}
