import { ClientMessageType, type GameActionClientMessageWire } from '../message-types.js';
import { parseGameActionWire } from '../game-action-wire.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export function parseGameActionClientMessageWire(
  record: Record<string, unknown>,
): GameActionClientMessageWire {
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
    action: parseGameActionWire(record['action']),
  };
}
