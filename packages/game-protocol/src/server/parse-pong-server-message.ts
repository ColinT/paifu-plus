import { ServerMessageType } from '../message-types.js';
import { createStringSet, parseStringFromSetOrThrow } from '@paifu/parse';

export type PongServerMessage = { readonly type: ServerMessageType.Pong };

export function parsePongServerMessage(record: Record<string, unknown>): PongServerMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.Pong),
    `PongServerMessage expects wire field "type" to be "${ServerMessageType.Pong}"`,
  );
  return { type: wireType };
}
