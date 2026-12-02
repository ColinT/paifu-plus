import { ServerMessageType, type ServerMessage } from '../message-types.js';
import { isRecord } from '../wire.js';
import { ServerWireMessage } from './server-wire-message.js';

export class PongServerMessage extends ServerWireMessage {
  readonly type = ServerMessageType.Pong;

  static parse(raw: unknown): PongServerMessage | undefined {
    if (!isRecord(raw) || raw['type'] !== ServerMessageType.Pong) {
      return undefined;
    }
    return new PongServerMessage();
  }

  toWire(): ServerMessage {
    return { type: ServerMessageType.Pong };
  }
}
