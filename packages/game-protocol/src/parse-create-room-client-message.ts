import { ClientMessageType } from './message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type CreateRoomClientMessage = {
  readonly type: ClientMessageType.CreateRoom;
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
  if (record['roomId'] !== undefined) {
    throw new Error('Create room message must not include roomId; the server assigns it');
  }
  return {
    type: wireType,
    rulesetId: parseStringOrThrow(
      record['rulesetId'],
      'Create room message field "rulesetId" must be a string',
    ),
  };
}
