import { ServerMessageType } from './message-types.js';
import { createStringSet, parseStringFromSetOrThrow } from '@paifu/parse';

export type AuthenticatedServerMessage = {
  readonly type: ServerMessageType.Authenticated;
};

export function parseAuthenticatedServerMessage(
  record: Record<string, unknown>,
): AuthenticatedServerMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.Authenticated),
    `AuthenticatedServerMessage expects wire field "type" to be "${ServerMessageType.Authenticated}"`,
  );
  return { type: wireType };
}
