import { ServerMessageType } from './message-types.js';
import {
  createStringSet,
  parseRecordOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
} from '@paifu/parse';

export type RoomKickedServerMessage = {
  readonly type: ServerMessageType.RoomKicked;
  readonly roomId: string;
  readonly reason: string;
};

export function parseRoomKickedServerMessage(raw: unknown): RoomKickedServerMessage {
  const record = parseRecordOrThrow(raw, 'Room kicked message must be an object');
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.RoomKicked),
    `RoomKickedServerMessage expects wire field "type" to be "${ServerMessageType.RoomKicked}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Room kicked message field "roomId" must be a string',
    ),
    reason: parseStringOrThrow(
      record['reason'],
      'Room kicked message field "reason" must be a string',
    ),
  };
}
