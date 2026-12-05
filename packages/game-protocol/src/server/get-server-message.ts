import { createStringSet, parseRecordOrThrow, parseStringFromSetOrThrow } from '@paifu/parse';
import { parseMatchSnapshotServerMessageWire } from '../client/parse-match-snapshot-server-message-wire.js';
import { ServerMessageType } from '../message-types.js';
import { ActionRejectedServerMessage } from './action-rejected-server-message.js';
import { HelloServerMessage } from './hello-server-message.js';
import { MatchSnapshotServerMessage } from './match-snapshot-server-message.js';
import { ProtocolErrorServerMessage } from './protocol-error-server-message.js';
import { PongServerMessage } from './pong-server-message.js';
import { RoomStateServerMessage } from './room-state-server-message.js';
import { parseServerMessageWire } from './parse-server-message-wire.js';
import type { ServerWireMessage } from './server-wire-message.js';

const SERVER_MESSAGE_TYPE_SET = createStringSet(
  ServerMessageType.Pong,
  ServerMessageType.Hello,
  ServerMessageType.RoomState,
  ServerMessageType.MatchSnapshot,
  ServerMessageType.ActionRejected,
  ServerMessageType.ProtocolError,
);

/** Parse an inbound server → client WebSocket frame (mahjong-web and other clients). */
export function getServerMessage(raw: unknown): ServerWireMessage {
  const record = parseRecordOrThrow(raw, 'Server message must be a JSON object');
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    SERVER_MESSAGE_TYPE_SET,
    'Server message field "type" must be a known message type',
  );

  if (wireType === ServerMessageType.MatchSnapshot) {
    return MatchSnapshotServerMessage.fromWire(parseMatchSnapshotServerMessageWire(record));
  }

  const wire = parseServerMessageWire(raw);
  switch (wire.type) {
    case ServerMessageType.Pong:
      return PongServerMessage.fromWire(wire);
    case ServerMessageType.Hello:
      return HelloServerMessage.fromWire(wire);
    case ServerMessageType.RoomState:
      return RoomStateServerMessage.fromWire(wire);
    case ServerMessageType.ActionRejected:
      return ActionRejectedServerMessage.fromWire(wire);
    case ServerMessageType.ProtocolError:
      return ProtocolErrorServerMessage.fromWire(wire);
    default:
      throw new Error(`Unhandled server message type: ${wireType}`);
  }
}
