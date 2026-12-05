import {
  ClientMessageType,
  type ClientMessage,
  type GameActionClientMessageWire,
  type JoinRoomClientMessageWire,
  type PingClientMessageWire,
} from '../message-types.js';
import { parseGameActionWire } from '../game-action-wire.js';
import {
  createStringSet,
  parseRecordOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
} from '@paifu/parse';

export type {
  ClientMessage as ClientMessageWire,
  JoinRoomClientMessageWire,
  PingClientMessageWire,
};

const CLIENT_MESSAGE_TYPE_SET = createStringSet(
  ClientMessageType.Ping,
  ClientMessageType.JoinRoom,
  ClientMessageType.GameAction,
);

export function parsePingClientMessageWire(record: Record<string, unknown>): PingClientMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.Ping),
    `PingClientMessage expects wire field "type" to be "${ClientMessageType.Ping}"`,
  );
  return { type: wireType };
}

export function parseGameActionClientMessageWire(
  record: Record<string, unknown>,
): GameActionClientMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.GameAction),
    `GameActionClientMessage expects wire field "type" to be "${ClientMessageType.GameAction}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Game action message field "roomId" must be a string',
    ),
    action: parseGameActionWire(record['action']),
  };
}

export function parseJoinRoomClientMessageWire(
  record: Record<string, unknown>,
): JoinRoomClientMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.JoinRoom),
    `JoinRoomClientMessage expects wire field "type" to be "${ClientMessageType.JoinRoom}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Join room message field "roomId" must be a string',
    ),
    rulesetId: parseStringOrThrow(
      record['rulesetId'],
      'Join room message field "rulesetId" must be a string',
    ),
    idToken: parseStringOrThrow(
      record['idToken'],
      'Join room message field "idToken" must be a string',
    ),
    ...(typeof record['displayName'] === 'string' ? { displayName: record['displayName'] } : {}),
  };
}

export function parseClientMessageWire(raw: unknown): ClientMessage {
  const record = parseRecordOrThrow(raw, 'Client message must be a JSON object');
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    CLIENT_MESSAGE_TYPE_SET,
    'Client message field "type" must be a known message type',
  );
  switch (wireType) {
    case ClientMessageType.Ping:
      return parsePingClientMessageWire(record);
    case ClientMessageType.JoinRoom:
      return parseJoinRoomClientMessageWire(record);
    case ClientMessageType.GameAction:
      return parseGameActionClientMessageWire(record);
    default:
      throw new Error(`Unknown client message type: ${wireType}`);
  }
}
