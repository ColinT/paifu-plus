import { ClientMessageType, type ClientMessage } from '../message-types.js';
import { parseWireMessageTypeOrThrow } from '../parse-utilities.js';
import { ClientWireMessage } from './client-wire-message.js';

export class PingClientMessage extends ClientWireMessage {
  readonly type = ClientMessageType.Ping;

  static parse(record: Record<string, unknown>): PingClientMessage {
    parseWireMessageTypeOrThrow(record, ClientMessageType.Ping, 'PingClientMessage');
    return new PingClientMessage();
  }

  toWire(): ClientMessage {
    return { type: ClientMessageType.Ping };
  }
}
