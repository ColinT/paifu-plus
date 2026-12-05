import { ClientMessageType } from '../message-types.js';
import type { PingClientMessageWire } from './parse-ping-client-message-wire.js';
import { ClientWireMessage } from './client-wire-message.js';

export class PingClientMessage extends ClientWireMessage {
  readonly type = ClientMessageType.Ping;

  static fromWire(wire: PingClientMessageWire): PingClientMessage {
    if (wire.type !== ClientMessageType.Ping) {
      throw new Error('PingClientMessage.fromWire expects type "ping"');
    }
    return new PingClientMessage();
  }

  toWire(): PingClientMessageWire {
    return { type: ClientMessageType.Ping };
  }
}
