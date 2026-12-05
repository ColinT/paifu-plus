import { ServerMessageType } from '../message-types.js';
import type { ActionRejectedServerMessageWire } from './parse-action-rejected-server-message-wire.js';
import { ServerWireMessage } from './server-wire-message.js';

export class ActionRejectedServerMessage extends ServerWireMessage {
  readonly type = ServerMessageType.ActionRejected;

  constructor(
    readonly roomId: string,
    readonly reason: string,
  ) {
    super();
  }

  static fromWire(wire: ActionRejectedServerMessageWire): ActionRejectedServerMessage {
    if (wire.type !== ServerMessageType.ActionRejected) {
      throw new Error('ActionRejectedServerMessage.fromWire expects type "action_rejected"');
    }
    return new ActionRejectedServerMessage(wire.roomId, wire.reason);
  }

  toWire(): ActionRejectedServerMessageWire {
    return {
      type: ServerMessageType.ActionRejected,
      roomId: this.roomId,
      reason: this.reason,
    };
  }
}
