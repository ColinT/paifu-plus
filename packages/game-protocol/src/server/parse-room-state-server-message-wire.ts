import { ServerMessageType } from '../message-types.js';
import {
  createStringSet,
  parseNumberOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
} from '@paifu/parse';

export type RoomStateServerMessageWire = {
  readonly type: ServerMessageType.RoomState;
  readonly roomId: string;
  readonly revision: number;
};

export function parseRoomStateServerMessageWire(
  record: Record<string, unknown>,
): RoomStateServerMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.RoomState),
    `RoomStateServerMessage expects wire field "type" to be "${ServerMessageType.RoomState}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Room state message field "roomId" must be a string',
    ),
    revision: parseNumberOrThrow(
      record['revision'],
      'Room state message field "revision" must be a number',
    ),
  };
}
