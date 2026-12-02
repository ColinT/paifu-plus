import { ClientMessageType, type ClientMessage } from '../message-types.js';
import { isRecord } from '../wire.js';
import { ClientWireMessage } from './client-wire-message.js';

export class JoinRoomClientMessage extends ClientWireMessage {
  readonly type = ClientMessageType.JoinRoom;

  constructor(
    readonly roomId: string,
    readonly rulesetId: string,
  ) {
    super();
  }

  static parse(raw: unknown): JoinRoomClientMessage | undefined {
    if (!isRecord(raw) || raw['type'] !== ClientMessageType.JoinRoom) {
      return undefined;
    }
    const roomId = raw['roomId'];
    const rulesetId = raw['rulesetId'];
    if (typeof roomId !== 'string' || typeof rulesetId !== 'string') {
      return undefined;
    }
    return new JoinRoomClientMessage(roomId, rulesetId);
  }

  toWire(): ClientMessage {
    return {
      type: ClientMessageType.JoinRoom,
      roomId: this.roomId,
      rulesetId: this.rulesetId,
    };
  }
}
