import { ClientMessageType } from '../message-types.js';
import { parseRecordOrThrow, parseStringOrThrow } from '../parse-utilities.js';
import type { ClientWireMessage } from './client-wire-message.js';
import { JoinRoomClientMessage } from './join-room-client-message.js';
import { PingClientMessage } from './ping-client-message.js';

export function getClientMessage(raw: unknown): ClientWireMessage {
  const record = parseRecordOrThrow(raw, 'Client message must be a JSON object');
  const wireType = parseStringOrThrow(record['type'], 'Client message field "type" must be a string');
  switch (wireType) {
    case ClientMessageType.Ping:
      return PingClientMessage.parse(record);
    case ClientMessageType.JoinRoom:
      return JoinRoomClientMessage.parse(record);
    default:
      throw new Error(`Unknown client message type: ${wireType}`);
  }
}
