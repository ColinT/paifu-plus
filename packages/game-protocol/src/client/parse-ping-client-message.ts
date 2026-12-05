import { ClientMessageType } from '../message-types.js';
import { createStringSet, parseStringFromSetOrThrow } from '@paifu/parse';

export type PingClientMessage = { readonly type: ClientMessageType.Ping };

export function parsePingClientMessage(record: Record<string, unknown>): PingClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.Ping),
    `PingClientMessage expects wire field "type" to be "${ClientMessageType.Ping}"`,
  );
  return { type: wireType };
}
