import { ClientMessageType } from '../message-types.js';
import type { JoinRoomClientMessageWire } from './parse-join-room-client-message-wire.js';
import { ClientWireMessage } from './client-wire-message.js';

export class JoinRoomClientMessage extends ClientWireMessage {
  readonly type = ClientMessageType.JoinRoom;

  constructor(
    readonly roomId: string,
    readonly rulesetId: string,
  ) {
    super();
  }

  static fromWire(wire: JoinRoomClientMessageWire): JoinRoomClientMessage {
    if (wire.type !== ClientMessageType.JoinRoom) {
      throw new Error('JoinRoomClientMessage.fromWire expects type "join_room"');
    }
    return new JoinRoomClientMessage(wire.roomId, wire.rulesetId);
  }

  toWire(): JoinRoomClientMessageWire {
    return {
      type: ClientMessageType.JoinRoom,
      roomId: this.roomId,
      rulesetId: this.rulesetId,
    };
  }
}
