import { JoinRoomClientMessage } from './join-room-client-message.js';
import { PingClientMessage } from './ping-client-message.js';
import type { ClientWireMessage } from './client-wire-message.js';

const clientMessageParsers = [PingClientMessage.parse, JoinRoomClientMessage.parse] as const;

export function getClientMessage(raw: unknown): ClientWireMessage | undefined {
  for (const parse of clientMessageParsers) {
    const message = parse(raw);
    if (message) {
      return message;
    }
  }
  return undefined;
}
