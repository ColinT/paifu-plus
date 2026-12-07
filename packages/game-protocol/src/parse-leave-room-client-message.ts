import { ClientMessageType } from './message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type LeaveRoomClientMessage = {
  readonly type: ClientMessageType.LeaveRoom;
  readonly roomId: string;
};

export function parseLeaveRoomClientMessage(
  record: Record<string, unknown>,
): LeaveRoomClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.LeaveRoom),
    `LeaveRoomClientMessage expects wire field "type" to be "${ClientMessageType.LeaveRoom}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Leave room message field "roomId" must be a string',
    ),
  };
}
