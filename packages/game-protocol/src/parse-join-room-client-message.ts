import { ClientMessageType } from './message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type JoinRoomClientMessage = {
  readonly type: ClientMessageType.JoinRoom;
  readonly roomId: string;
};

export function parseJoinRoomClientMessage(record: Record<string, unknown>): JoinRoomClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.JoinRoom),
    `JoinRoomClientMessage expects wire field "type" to be "${ClientMessageType.JoinRoom}"`,
  );
  const roomId = parseStringOrThrow(
    record['roomId'],
    'Join room message field "roomId" must be a string',
  );
  if (!/^\d{5}$/.test(roomId)) {
    throw new Error('Join room message field "roomId" must be a five-digit string');
  }
  return {
    type: wireType,
    roomId,
  };
}
