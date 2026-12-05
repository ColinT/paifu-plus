import { ClientMessageType, type ClientMessage } from '../message-types.js';
import { createStringSet, parseRecordOrThrow, parseStringFromSetOrThrow } from '@paifu/parse';
import { parseGameActionClientMessageWire } from './parse-game-action-client-message-wire.js';
import { parseJoinRoomClientMessageWire } from './parse-join-room-client-message-wire.js';
import { parsePingClientMessageWire } from './parse-ping-client-message-wire.js';

export type { ClientMessage as ClientMessageWire } from '../message-types.js';
export type { JoinRoomClientMessageWire } from './parse-join-room-client-message-wire.js';
export type { PingClientMessageWire } from './parse-ping-client-message-wire.js';

const CLIENT_MESSAGE_TYPE_SET = createStringSet(
  ClientMessageType.Ping,
  ClientMessageType.JoinRoom,
  ClientMessageType.GameAction,
);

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
