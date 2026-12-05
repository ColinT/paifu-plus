import { ServerMessageType } from '../message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type ActionRejectedServerMessageWire = {
  readonly type: ServerMessageType.ActionRejected;
  readonly roomId: string;
  readonly reason: string;
};

export function parseActionRejectedServerMessageWire(
  record: Record<string, unknown>,
): ActionRejectedServerMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.ActionRejected),
    `ActionRejectedServerMessage expects wire field "type" to be "${ServerMessageType.ActionRejected}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(record['roomId'], 'Action rejected field "roomId" must be a string'),
    reason: parseStringOrThrow(record['reason'], 'Action rejected field "reason" must be a string'),
  };
}
