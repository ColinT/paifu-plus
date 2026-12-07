import { ClientMessageType } from './message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type CancelReadyClientMessage = {
  readonly type: ClientMessageType.CancelReady;
  readonly roomId: string;
};

export function parseCancelReadyClientMessage(
  record: Record<string, unknown>,
): CancelReadyClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.CancelReady),
    `CancelReadyClientMessage expects wire field "type" to be "${ClientMessageType.CancelReady}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Cancel ready message field "roomId" must be a string',
    ),
  };
}
