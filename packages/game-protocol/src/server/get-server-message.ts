import { ServerMessageType } from '../message-types.js';
import { parseRecordOrThrow, parseStringOrThrow } from '../parse-utilities.js';
import { HelloServerMessage } from './hello-server-message.js';
import { PongServerMessage } from './pong-server-message.js';
import { RoomStateServerMessage } from './room-state-server-message.js';
import type { ServerWireMessage } from './server-wire-message.js';

export function getServerMessage(raw: unknown): ServerWireMessage {
  const record = parseRecordOrThrow(raw, 'Server message must be a JSON object');
  const wireType = parseStringOrThrow(record['type'], 'Server message field "type" must be a string');
  switch (wireType) {
    case ServerMessageType.Pong:
      return PongServerMessage.parse(record);
    case ServerMessageType.Hello:
      return HelloServerMessage.parse(record);
    case ServerMessageType.RoomState:
      return RoomStateServerMessage.parse(record);
    default:
      throw new Error(`Unknown server message type: ${wireType}`);
  }
}
