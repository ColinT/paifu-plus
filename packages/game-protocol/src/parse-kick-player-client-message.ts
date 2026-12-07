import { ClientMessageType } from './message-types.js';
import {
  createStringSet,
  parseNumberOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
} from '@paifu/parse';

export type KickPlayerClientMessage = {
  readonly type: ClientMessageType.KickPlayer;
  readonly roomId: string;
  readonly seat: number;
};

export function parseKickPlayerClientMessage(
  record: Record<string, unknown>,
): KickPlayerClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.KickPlayer),
    `KickPlayerClientMessage expects wire field "type" to be "${ClientMessageType.KickPlayer}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Kick player message field "roomId" must be a string',
    ),
    seat: parseNumberOrThrow(record['seat'], 'Kick player message field "seat" must be a number'),
  };
}
