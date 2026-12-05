import { parseMatchSnapshotServerMessageWire } from '../client/parse-match-snapshot-server-message-wire.js';
import { ServerMessageType, type ServerMessage } from '../message-types.js';
import { createStringSet, parseRecordOrThrow, parseStringFromSetOrThrow } from '@paifu/parse';
import { parseActionRejectedServerMessageWire } from './parse-action-rejected-server-message-wire.js';
import { parseHelloServerMessageWire } from './parse-hello-server-message-wire.js';
import { parsePongServerMessageWire } from './parse-pong-server-message-wire.js';
import { parseProtocolErrorServerMessageWire } from './parse-protocol-error-server-message-wire.js';
import { parseRoomStateServerMessageWire } from './parse-room-state-server-message-wire.js';

export type {
  ServerMessage as ServerMessageWire,
  HelloServerMessageWire,
  PongServerMessageWire,
  RoomStateServerMessageWire,
} from '../message-types.js';

const SERVER_MESSAGE_TYPE_SET = createStringSet(
  ServerMessageType.Pong,
  ServerMessageType.Hello,
  ServerMessageType.RoomState,
  ServerMessageType.MatchSnapshot,
  ServerMessageType.ActionRejected,
  ServerMessageType.ProtocolError,
);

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
