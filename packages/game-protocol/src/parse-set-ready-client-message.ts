import { ClientMessageType } from './message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type SetReadyClientMessage = {
  readonly type: ClientMessageType.SetReady;
  readonly roomId: string;
};

export function parseSetReadyClientMessage(record: Record<string, unknown>): SetReadyClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.SetReady),
    `SetReadyClientMessage expects wire field "type" to be "${ClientMessageType.SetReady}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Set ready message field "roomId" must be a string',
    ),
  };
}
