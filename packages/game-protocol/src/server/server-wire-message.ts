import type { ServerMessage, ServerMessageType } from '../message-types.js';
import { getEncodedWire } from '../wire.js';

export abstract class ServerWireMessage {
  abstract readonly type: ServerMessageType;

  abstract toWire(): ServerMessage;

  getEncoded(): string {
    return getEncodedWire(this.toWire());
  }
}
