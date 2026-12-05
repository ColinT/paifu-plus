import { ServerMessageType } from '../message-types.js';
import type { RoomStateServerMessageWire } from './parse-room-state-server-message-wire.js';
import { ServerWireMessage } from './server-wire-message.js';

export class RoomStateServerMessage extends ServerWireMessage {
  readonly type = ServerMessageType.RoomState;

  constructor(
    readonly roomId: string,
    readonly revision: number,
  ) {
    super();
  }

  static fromWire(wire: RoomStateServerMessageWire): RoomStateServerMessage {
    if (wire.type !== ServerMessageType.RoomState) {
      throw new Error('RoomStateServerMessage.fromWire expects type "room_state"');
    }
    return new RoomStateServerMessage(wire.roomId, wire.revision);
  }

  toWire(): RoomStateServerMessageWire {
    return {
      type: ServerMessageType.RoomState,
      roomId: this.roomId,
      revision: this.revision,
    };
  }
}
