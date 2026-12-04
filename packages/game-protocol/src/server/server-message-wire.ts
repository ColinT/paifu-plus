import {
  ServerMessageType,
  type ActionRejectedServerMessageWire,
  type HelloServerMessageWire,
  type MatchSnapshotServerMessageWire,
  type MatchSnapshotWire,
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
  ServerMessageType.MatchSnapshot,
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

export function parseMatchSnapshotWire(raw: unknown): MatchSnapshotWire {
  const record = parseRecordOrThrow(raw, 'Match snapshot must be an object');
  const rulesetId = parseStringOrThrow(record['rulesetId'], 'snapshot.rulesetId must be a string');
  const revision = parseNumberOrThrow(record['revision'], 'snapshot.revision must be a number');
  const gamePhase = parseStringOrThrow(record['gamePhase'], 'snapshot.gamePhase must be a string');
  if (gamePhase !== 'waiting' && gamePhase !== 'playing' && gamePhase !== 'hand_end') {
    throw new Error('snapshot.gamePhase must be waiting, playing, or hand_end');
  }
  return {
    rulesetId,
    revision,
    gamePhase,
    seats: record['seats'] as MatchSnapshotWire['seats'],
    kyoku: (record['kyoku'] ?? null) as MatchSnapshotWire['kyoku'],
    selfSeat: (record['selfSeat'] ?? null) as number | null,
    concealed: (record['concealed'] ?? null) as readonly number[] | null,
    legalActions: record['legalActions'] as MatchSnapshotWire['legalActions'],
  };
}

export function parseMatchSnapshotServerMessageWire(
  record: Record<string, unknown>,
): MatchSnapshotServerMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.MatchSnapshot),
    `MatchSnapshotServerMessage expects wire field "type" to be "${ServerMessageType.MatchSnapshot}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(record['roomId'], 'Match snapshot field "roomId" must be a string'),
    snapshot: parseMatchSnapshotWire(record['snapshot']),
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
    code: parseStringOrThrow(record['code'], 'Protocol error field "code" must be a string'),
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
    case ServerMessageType.MatchSnapshot:
      return parseMatchSnapshotServerMessageWire(record);
    case ServerMessageType.ActionRejected:
      return parseActionRejectedServerMessageWire(record);
    case ServerMessageType.ProtocolError:
      return parseProtocolErrorServerMessageWire(record);
    default:
      throw new Error(`Unknown server message type: ${wireType}`);
  }
}
