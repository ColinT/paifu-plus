import { ClientMessageType, type ClientMessage } from './message-types.js';
import { createStringSet, parseRecordOrThrow, parseStringFromSetOrThrow } from '@paifu/parse';
import { parseAssignCpuClientMessage } from './parse-assign-cpu-client-message.js';
import { parseAuthenticateClientMessage } from './parse-authenticate-client-message.js';
import { parseCancelReadyClientMessage } from './parse-cancel-ready-client-message.js';
import { parseCreateRoomClientMessage } from './parse-create-room-client-message.js';
import { parseDismissHandEndClientMessage } from './parse-dismiss-hand-end-client-message.js';
import { parseGameActionClientMessage } from './parse-game-action-client-message.js';
import { parseJoinRoomClientMessage } from './parse-join-room-client-message.js';
import { parseKickPlayerClientMessage } from './parse-kick-player-client-message.js';
import { parseLeaveRoomClientMessage } from './parse-leave-room-client-message.js';
import { parsePingClientMessage } from './parse-ping-client-message.js';
import { parseSetReadyClientMessage } from './parse-set-ready-client-message.js';
import { parseStartMatchClientMessage } from './parse-start-match-client-message.js';
import { parseUnassignCpuClientMessage } from './parse-unassign-cpu-client-message.js';

const CLIENT_MESSAGE_TYPE_SET = createStringSet(
  ClientMessageType.Authenticate,
  ClientMessageType.Ping,
  ClientMessageType.CreateRoom,
  ClientMessageType.JoinRoom,
  ClientMessageType.LeaveRoom,
  ClientMessageType.SetReady,
  ClientMessageType.CancelReady,
  ClientMessageType.AssignCpu,
  ClientMessageType.UnassignCpu,
  ClientMessageType.KickPlayer,
  ClientMessageType.StartMatch,
  ClientMessageType.GameAction,
  ClientMessageType.DismissHandEnd,
);

export function parseClientMessage(raw: unknown): ClientMessage {
  const record = parseRecordOrThrow(raw, 'Client message must be a JSON object');
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    CLIENT_MESSAGE_TYPE_SET,
    'Client message field "type" must be a known message type',
  );
  switch (wireType) {
    case ClientMessageType.Authenticate:
      return parseAuthenticateClientMessage(record);
    case ClientMessageType.Ping:
      return parsePingClientMessage(record);
    case ClientMessageType.CreateRoom:
      return parseCreateRoomClientMessage(record);
    case ClientMessageType.JoinRoom:
      return parseJoinRoomClientMessage(record);
    case ClientMessageType.LeaveRoom:
      return parseLeaveRoomClientMessage(record);
    case ClientMessageType.SetReady:
      return parseSetReadyClientMessage(record);
    case ClientMessageType.CancelReady:
      return parseCancelReadyClientMessage(record);
    case ClientMessageType.AssignCpu:
      return parseAssignCpuClientMessage(record);
    case ClientMessageType.UnassignCpu:
      return parseUnassignCpuClientMessage(record);
    case ClientMessageType.KickPlayer:
      return parseKickPlayerClientMessage(record);
    case ClientMessageType.StartMatch:
      return parseStartMatchClientMessage(record);
    case ClientMessageType.GameAction:
      return parseGameActionClientMessage(record);
    case ClientMessageType.DismissHandEnd:
      return parseDismissHandEndClientMessage(record);
    default:
      throw new Error(`Unknown client message type: ${wireType}`);
  }
}
