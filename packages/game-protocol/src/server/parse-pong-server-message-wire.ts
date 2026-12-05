import { ServerMessageType } from '../message-types.js';
import { createStringSet, parseStringFromSetOrThrow } from '@paifu/parse';

export type PongServerMessageWire = { readonly type: ServerMessageType.Pong };

export function parsePongServerMessageWire(record: Record<string, unknown>): PongServerMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.Pong),
    `PongServerMessage expects wire field "type" to be "${ServerMessageType.Pong}"`,
  );
  return { type: wireType };
}
