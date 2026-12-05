import type { GameAction } from '../game-action.js';
import { parseGameAction } from '../game-action.js';
import { ClientMessageType } from '../message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type GameActionClientMessage = {
  readonly type: ClientMessageType.GameAction;
  readonly roomId: string;
  readonly action: GameAction;
};

export function parseGameActionClientMessage(
  record: Record<string, unknown>,
): GameActionClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.GameAction),
    `GameActionClientMessage expects wire field "type" to be "${ClientMessageType.GameAction}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Game action message field "roomId" must be a string',
    ),
    action: parseGameAction(record['action']),
  };
}
