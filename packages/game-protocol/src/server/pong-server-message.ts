import { ServerMessageType } from '../message-types.js';
import type { PongServerMessageWire } from './parse-pong-server-message-wire.js';
import { ServerWireMessage } from './server-wire-message.js';

export class PongServerMessage extends ServerWireMessage {
  readonly type = ServerMessageType.Pong;

  static fromWire(wire: PongServerMessageWire): PongServerMessage {
    if (wire.type !== ServerMessageType.Pong) {
      throw new Error('PongServerMessage.fromWire expects type "pong"');
    }
    return new PongServerMessage();
  }

  toWire(): PongServerMessageWire {
    return { type: ServerMessageType.Pong };
  }
}
