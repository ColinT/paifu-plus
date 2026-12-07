import { ClientMessageType } from './message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type StartMatchClientMessage = {
  readonly type: ClientMessageType.StartMatch;
  readonly roomId: string;
};

export function parseStartMatchClientMessage(
  record: Record<string, unknown>,
): StartMatchClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.StartMatch),
    `StartMatchClientMessage expects wire field "type" to be "${ClientMessageType.StartMatch}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Start match message field "roomId" must be a string',
    ),
  };
}
