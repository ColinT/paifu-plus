import { ServerMessageType } from '../message-types.js';
import type { HelloServerMessageWire } from './parse-hello-server-message-wire.js';
import { ServerWireMessage } from './server-wire-message.js';

export class HelloServerMessage extends ServerWireMessage {
  readonly type = ServerMessageType.Hello;

  constructor(readonly service: string) {
    super();
  }

  static fromWire(wire: HelloServerMessageWire): HelloServerMessage {
    if (wire.type !== ServerMessageType.Hello) {
      throw new Error('HelloServerMessage.fromWire expects type "hello"');
    }
    return new HelloServerMessage(wire.service);
  }

  toWire(): HelloServerMessageWire {
    return { type: ServerMessageType.Hello, service: this.service };
  }
}
