import { ClientMessageType } from './message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type CreateRoomClientMessage = {
  readonly type: ClientMessageType.CreateRoom;
  readonly roomId: string;
  readonly rulesetId: string;
};

export function parseCreateRoomClientMessage(
  record: Record<string, unknown>,
): CreateRoomClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.CreateRoom),
    `CreateRoomClientMessage expects wire field "type" to be "${ClientMessageType.CreateRoom}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Create room message field "roomId" must be a string',
    ),
    rulesetId: parseStringOrThrow(
      record['rulesetId'],
      'Create room message field "rulesetId" must be a string',
    ),
  };
}
