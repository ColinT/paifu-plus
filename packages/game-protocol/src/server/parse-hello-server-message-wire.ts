import { ServerMessageType } from '../message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';

export type HelloServerMessageWire = {
  readonly type: ServerMessageType.Hello;
  readonly service: string;
};

export function parseHelloServerMessageWire(
  record: Record<string, unknown>,
): HelloServerMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.Hello),
    `HelloServerMessage expects wire field "type" to be "${ServerMessageType.Hello}"`,
  );
  return {
    type: wireType,
    service: parseStringOrThrow(
      record['service'],
      'Hello message field "service" must be a string',
    ),
  };
}
