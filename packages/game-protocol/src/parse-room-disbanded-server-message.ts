import { ServerMessageType } from './message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type RoomDisbandedServerMessage = {
  readonly type: ServerMessageType.RoomDisbanded;
  readonly roomId: string;
  readonly reason: string;
};

export function parseRoomDisbandedServerMessage(
  record: Record<string, unknown>,
): RoomDisbandedServerMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.RoomDisbanded),
    `RoomDisbandedServerMessage expects wire field "type" to be "${ServerMessageType.RoomDisbanded}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Room disbanded message field "roomId" must be a string',
    ),
    reason: parseStringOrThrow(
      record['reason'],
      'Room disbanded message field "reason" must be a string',
    ),
  };
}
