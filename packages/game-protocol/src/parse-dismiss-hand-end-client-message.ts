import { ClientMessageType } from './message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type DismissHandEndClientMessage = {
  readonly type: ClientMessageType.DismissHandEnd;
  readonly roomId: string;
};

export function parseDismissHandEndClientMessage(
  record: Record<string, unknown>,
): DismissHandEndClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.DismissHandEnd),
    `DismissHandEndClientMessage expects wire field "type" to be "${ClientMessageType.DismissHandEnd}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Dismiss hand end message field "roomId" must be a string',
    ),
  };
}
