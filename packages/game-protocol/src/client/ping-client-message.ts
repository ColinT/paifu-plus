import { ClientMessageType, type ClientMessage } from '../message-types.js';
import { isRecord } from '../wire.js';
import { ClientWireMessage } from './client-wire-message.js';

export class PingClientMessage extends ClientWireMessage {
  readonly type = ClientMessageType.Ping;

  static parse(raw: unknown): PingClientMessage | undefined {
    if (!isRecord(raw) || raw['type'] !== ClientMessageType.Ping) {
      return undefined;
    }
    return new PingClientMessage();
  }

  toWire(): ClientMessage {
    return { type: ClientMessageType.Ping };
  }
}
