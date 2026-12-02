import { ServerMessageType, type ServerMessage } from '../message-types.js';
import { parseWireMessageTypeOrThrow } from '../parse-utilities.js';
import { ServerWireMessage } from './server-wire-message.js';

export class PongServerMessage extends ServerWireMessage {
  readonly type = ServerMessageType.Pong;

  static parse(record: Record<string, unknown>): PongServerMessage {
    parseWireMessageTypeOrThrow(record, ServerMessageType.Pong, 'PongServerMessage');
    return new PongServerMessage();
  }

  toWire(): ServerMessage {
    return { type: ServerMessageType.Pong };
  }
}
