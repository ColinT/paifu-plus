import { HelloServerMessage } from './hello-server-message.js';
import { PongServerMessage } from './pong-server-message.js';
import { RoomStateServerMessage } from './room-state-server-message.js';
import type { ServerWireMessage } from './server-wire-message.js';

const serverMessageParsers = [
  PongServerMessage.parse,
  HelloServerMessage.parse,
  RoomStateServerMessage.parse,
] as const;

export function getServerMessage(raw: unknown): ServerWireMessage | undefined {
  for (const parse of serverMessageParsers) {
    const message = parse(raw);
    if (message) {
      return message;
    }
  }
  return undefined;
}
