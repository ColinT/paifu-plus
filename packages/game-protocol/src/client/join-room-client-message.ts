import { ClientMessageType, type ClientMessage } from '../message-types.js';
import { parseStringOrThrow, parseWireMessageTypeOrThrow } from '../parse-utilities.js';
import { ClientWireMessage } from './client-wire-message.js';

export class JoinRoomClientMessage extends ClientWireMessage {
  readonly type = ClientMessageType.JoinRoom;

  constructor(
    readonly roomId: string,
    readonly rulesetId: string,
  ) {
    super();
  }

  static parse(record: Record<string, unknown>): JoinRoomClientMessage {
    parseWireMessageTypeOrThrow(record, ClientMessageType.JoinRoom, 'JoinRoomClientMessage');
    const roomId = parseStringOrThrow(
      record['roomId'],
      'Join room message field "roomId" must be a string',
    );
    const rulesetId = parseStringOrThrow(
      record['rulesetId'],
      'Join room message field "rulesetId" must be a string',
    );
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
