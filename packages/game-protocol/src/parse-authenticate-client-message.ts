import { ClientMessageType } from './message-types.js';
import {
  createStringSet,
  parseNonEmptyTrimmedStringOrThrow,
  parseStringFromSetOrThrow,
} from '@paifu/parse';

export type AuthenticateClientMessage = {
  readonly type: ClientMessageType.Authenticate;
  readonly idToken: string;
};

export function parseAuthenticateClientMessage(
  record: Record<string, unknown>,
): AuthenticateClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.Authenticate),
    `AuthenticateClientMessage expects wire field "type" to be "${ClientMessageType.Authenticate}"`,
  );
  return {
    type: wireType,
    idToken: parseNonEmptyTrimmedStringOrThrow(
      record['idToken'],
      'Authenticate message field "idToken" must be a non-empty string',
    ),
  };
}
