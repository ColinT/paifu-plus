import { ProtocolErrorCode } from '../protocol-error-code.js';
import { ServerMessageType, type ProtocolErrorServerMessageWire } from '../message-types.js';
import { ServerWireMessage } from './server-wire-message.js';

export class ProtocolErrorServerMessage extends ServerWireMessage {
  readonly type = ServerMessageType.ProtocolError;

  constructor(
    readonly code: ProtocolErrorCode,
    readonly message: string,
  ) {
    super();
  }

  static fromWire(wire: ProtocolErrorServerMessageWire): ProtocolErrorServerMessage {
    if (wire.type !== ServerMessageType.ProtocolError) {
      throw new Error('ProtocolErrorServerMessage.fromWire expects type "protocol_error"');
    }
    return new ProtocolErrorServerMessage(wire.code, wire.message);
  }

  toWire(): ProtocolErrorServerMessageWire {
    return {
      type: ServerMessageType.ProtocolError,
      code: this.code,
      message: this.message,
    };
  }
}
