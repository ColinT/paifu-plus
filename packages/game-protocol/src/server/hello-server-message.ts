import { ServerMessageType, type ServerMessage } from '../message-types.js';
import { isRecord } from '../wire.js';
import { ServerWireMessage } from './server-wire-message.js';

export class HelloServerMessage extends ServerWireMessage {
  readonly type = ServerMessageType.Hello;

  constructor(readonly service: string) {
    super();
  }

  static parse(raw: unknown): HelloServerMessage | undefined {
    if (!isRecord(raw) || raw['type'] !== ServerMessageType.Hello) {
      return undefined;
    }
    const service = raw['service'];
    if (typeof service !== 'string') {
      return undefined;
    }
    return new HelloServerMessage(service);
  }

  toWire(): ServerMessage {
    return { type: ServerMessageType.Hello, service: this.service };
  }
}
