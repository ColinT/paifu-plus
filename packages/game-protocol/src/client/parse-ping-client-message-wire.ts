import { ClientMessageType } from '../message-types.js';
import { createStringSet, parseStringFromSetOrThrow } from '@paifu/parse';

export type PingClientMessageWire = { readonly type: ClientMessageType.Ping };

export function parsePingClientMessageWire(record: Record<string, unknown>): PingClientMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.Ping),
    `PingClientMessage expects wire field "type" to be "${ClientMessageType.Ping}"`,
  );
  return { type: wireType };
}
