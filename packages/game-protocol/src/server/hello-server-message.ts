import { ServerMessageType, type ServerMessage } from '../message-types.js';
import { parseStringOrThrow, parseWireMessageTypeOrThrow } from '../parse-utilities.js';
import { ServerWireMessage } from './server-wire-message.js';

export class HelloServerMessage extends ServerWireMessage {
  readonly type = ServerMessageType.Hello;

  constructor(readonly service: string) {
    super();
  }

  static parse(record: Record<string, unknown>): HelloServerMessage {
    parseWireMessageTypeOrThrow(record, ServerMessageType.Hello, 'HelloServerMessage');
    const service = parseStringOrThrow(
      record['service'],
      'Hello message field "service" must be a string',
    );
    return new HelloServerMessage(service);
  }

  toWire(): ServerMessage {
    return { type: ServerMessageType.Hello, service: this.service };
  }
}
