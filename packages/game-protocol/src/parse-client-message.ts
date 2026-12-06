import { ClientMessageType, type ClientMessage } from './message-types.js';
import { createStringSet, parseRecordOrThrow, parseStringFromSetOrThrow } from '@paifu/parse';
import { parseAssignCpuClientMessage } from './parse-assign-cpu-client-message.js';
import { parseCreateRoomClientMessage } from './parse-create-room-client-message.js';
import { parseGameActionClientMessage } from './parse-game-action-client-message.js';
import { parseJoinRoomClientMessage } from './parse-join-room-client-message.js';
import { parsePingClientMessage } from './parse-ping-client-message.js';

export type { AssignCpuClientMessage } from './parse-assign-cpu-client-message.js';
export type { CreateRoomClientMessage } from './parse-create-room-client-message.js';
export type { JoinRoomClientMessage } from './parse-join-room-client-message.js';
export type { PingClientMessage } from './parse-ping-client-message.js';

const CLIENT_MESSAGE_TYPE_SET = createStringSet(
  ClientMessageType.Ping,
  ClientMessageType.CreateRoom,
  ClientMessageType.JoinRoom,
  ClientMessageType.AssignCpu,
  ClientMessageType.GameAction,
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
    case ClientMessageType.AssignCpu:
      return parseAssignCpuClientMessage(record);
    case ClientMessageType.GameAction:
      return parseGameActionClientMessage(record);
    default:
      throw new Error(`Unknown client message type: ${wireType}`);
  }
}
