import {
  ClientMessageType,
  type ClientMessage,
  type JoinRoomClientMessageWire,
  type PingClientMessageWire,
} from '../message-types.js';
import {
  parseRecordOrThrow,
  parseStringOrThrow,
  parseWireMessageTypeOrThrow,
} from '../parse-utilities.js';

export type {
  ClientMessage as ClientMessageWire,
  JoinRoomClientMessageWire,
  PingClientMessageWire,
};

export function parsePingClientMessageWire(record: Record<string, unknown>): PingClientMessageWire {
  parseWireMessageTypeOrThrow(record, ClientMessageType.Ping, 'PingClientMessage');
  return { type: ClientMessageType.Ping };
}

export function parseJoinRoomClientMessageWire(
  record: Record<string, unknown>,
): JoinRoomClientMessageWire {
  parseWireMessageTypeOrThrow(record, ClientMessageType.JoinRoom, 'JoinRoomClientMessage');
  return {
    type: ClientMessageType.JoinRoom,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Join room message field "roomId" must be a string',
    ),
    rulesetId: parseStringOrThrow(
      record['rulesetId'],
      'Join room message field "rulesetId" must be a string',
    ),
  };
}

export function parseClientMessageWire(raw: unknown): ClientMessage {
  const record = parseRecordOrThrow(raw, 'Client message must be a JSON object');
  const wireType = parseStringOrThrow(
    record['type'],
    'Client message field "type" must be a string',
  );
  switch (wireType) {
    case ClientMessageType.Ping:
      return parsePingClientMessageWire(record);
    case ClientMessageType.JoinRoom:
      return parseJoinRoomClientMessageWire(record);
    default:
      throw new Error(`Unknown client message type: ${wireType}`);
  }
}
