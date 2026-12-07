import { parseMatchSnapshotServerMessage } from './parse-match-snapshot-server-message.js';
import { ServerMessageType, type ServerMessage } from './message-types.js';
import { createStringSet, parseRecordOrThrow, parseStringFromSetOrThrow } from '@paifu/parse';
import { parseActionRejectedServerMessage } from './parse-action-rejected-server-message.js';
import { parseAuthenticatedServerMessage } from './parse-authenticated-server-message.js';
import { parseHelloServerMessage } from './parse-hello-server-message.js';
import { parsePongServerMessage } from './parse-pong-server-message.js';
import { parseProtocolErrorServerMessage } from './parse-protocol-error-server-message.js';
import { parseRoomKickedServerMessage } from './parse-room-kicked-server-message.js';
import { parseRoomStateServerMessage } from './parse-room-state-server-message.js';

const SERVER_MESSAGE_TYPE_SET = createStringSet(
  ServerMessageType.Pong,
  ServerMessageType.Hello,
  ServerMessageType.Authenticated,
  ServerMessageType.RoomState,
  ServerMessageType.MatchSnapshot,
  ServerMessageType.RoomKicked,
  ServerMessageType.ActionRejected,
  ServerMessageType.ProtocolError,
);

export function parseServerMessage(raw: unknown): ServerMessage {
  const record = parseRecordOrThrow(raw, 'Server message must be a JSON object');
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    SERVER_MESSAGE_TYPE_SET,
    'Server message field "type" must be a known message type',
  );
  switch (wireType) {
    case ServerMessageType.Pong:
      return parsePongServerMessage(record);
    case ServerMessageType.Hello:
      return parseHelloServerMessage(record);
    case ServerMessageType.Authenticated:
      return parseAuthenticatedServerMessage(record);
    case ServerMessageType.RoomState:
      return parseRoomStateServerMessage(raw);
    case ServerMessageType.MatchSnapshot:
      return parseMatchSnapshotServerMessage(record);
    case ServerMessageType.RoomKicked:
      return parseRoomKickedServerMessage(raw);
    case ServerMessageType.ActionRejected:
      return parseActionRejectedServerMessage(record);
    case ServerMessageType.ProtocolError:
      return parseProtocolErrorServerMessage(record);
    default:
      throw new Error(`Unknown server message type: ${wireType}`);
  }
}
