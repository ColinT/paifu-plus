import { ClientMessageType, type JoinRoomClientMessageWire } from '../message-types.js';
import { ClientWireMessage } from './client-wire-message.js';

export class JoinRoomClientMessage extends ClientWireMessage {
  readonly type = ClientMessageType.JoinRoom;

  constructor(
    readonly roomId: string,
    readonly rulesetId: string,
    readonly idToken: string,
    readonly displayName?: string,
  ) {
    super();
  }

  static fromWire(wire: JoinRoomClientMessageWire): JoinRoomClientMessage {
    if (wire.type !== ClientMessageType.JoinRoom) {
      throw new Error('JoinRoomClientMessage.fromWire expects type "join_room"');
    }
    return new JoinRoomClientMessage(wire.roomId, wire.rulesetId, wire.idToken, wire.displayName);
  }

  toWire(): JoinRoomClientMessageWire {
    return {
      type: ClientMessageType.JoinRoom,
      roomId: this.roomId,
      rulesetId: this.rulesetId,
      idToken: this.idToken,
      ...(this.displayName !== undefined ? { displayName: this.displayName } : {}),
    };
  }
}
