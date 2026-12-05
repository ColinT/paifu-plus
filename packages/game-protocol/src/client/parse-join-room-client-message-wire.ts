import { ClientMessageType } from '../message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type JoinRoomClientMessageWire = {
  readonly type: ClientMessageType.JoinRoom;
  readonly roomId: string;
  readonly rulesetId: string;
};

export function parseJoinRoomClientMessageWire(
  record: Record<string, unknown>,
): JoinRoomClientMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.JoinRoom),
    `JoinRoomClientMessage expects wire field "type" to be "${ClientMessageType.JoinRoom}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Join room message field "roomId" must be a string',
    ),
    rulesetId: parseStringOrThrow(
      record['rulesetId'],
      'Join room message field "rulesetId" must be a string',
    ),
  };
}
