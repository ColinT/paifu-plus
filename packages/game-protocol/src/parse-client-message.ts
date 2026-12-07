import { ClientMessageType, type ClientMessage } from './message-types.js';
import { createStringSet, parseRecordOrThrow, parseStringFromSetOrThrow } from '@paifu/parse';
import { parseCancelReadyClientMessage } from './parse-cancel-ready-client-message.js';
import { parseCreateRoomClientMessage } from './parse-create-room-client-message.js';
import { parseDisbandRoomClientMessage } from './parse-disband-room-client-message.js';
import { parseJoinRoomClientMessage } from './parse-join-room-client-message.js';
import { parseLeaveRoomClientMessage } from './parse-leave-room-client-message.js';
import { parsePingClientMessage } from './parse-ping-client-message.js';
import { parseSetReadyClientMessage } from './parse-set-ready-client-message.js';

const CLIENT_MESSAGE_TYPE_SET = createStringSet(
  ClientMessageType.Ping,
  ClientMessageType.CreateRoom,
  ClientMessageType.JoinRoom,
  ClientMessageType.LeaveRoom,
  ClientMessageType.DisbandRoom,
  ClientMessageType.SetReady,
  ClientMessageType.CancelReady,
);

export function parseClientMessage(raw: unknown): ClientMessage {
  const record = parseRecordOrThrow(raw, 'Client message must be a JSON object');
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    CLIENT_MESSAGE_TYPE_SET,
    'Client message field "type" must be a known message type',
  );
  switch (wireType) {
    case ClientMessageType.Ping:
      return parsePingClientMessage(record);
    case ClientMessageType.CreateRoom:
      return parseCreateRoomClientMessage(record);
    case ClientMessageType.JoinRoom:
      return parseJoinRoomClientMessage(record);
    case ClientMessageType.LeaveRoom:
      return parseLeaveRoomClientMessage(record);
    case ClientMessageType.DisbandRoom:
      return parseDisbandRoomClientMessage(record);
    case ClientMessageType.SetReady:
      return parseSetReadyClientMessage(record);
    case ClientMessageType.CancelReady:
      return parseCancelReadyClientMessage(record);
    default:
      throw new Error(`Unknown client message type: ${wireType}`);
  }
}
