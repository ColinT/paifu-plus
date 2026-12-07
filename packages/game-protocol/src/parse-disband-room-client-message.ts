import { ClientMessageType } from './message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type DisbandRoomClientMessage = {
  readonly type: ClientMessageType.DisbandRoom;
  readonly roomId: string;
};

export function parseDisbandRoomClientMessage(
  record: Record<string, unknown>,
): DisbandRoomClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.DisbandRoom),
    `DisbandRoomClientMessage expects wire field "type" to be "${ClientMessageType.DisbandRoom}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Disband room message field "roomId" must be a string',
    ),
  };
}
