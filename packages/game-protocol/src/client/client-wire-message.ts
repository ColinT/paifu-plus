import type { ClientMessage, ClientMessageType } from '../message-types.js';
import { getEncodedWire } from '../wire.js';

export abstract class ClientWireMessage {
  abstract readonly type: ClientMessageType;

  abstract toWire(): ClientMessage;

  getEncoded(): string {
    return getEncodedWire(this.toWire());
  }
}
