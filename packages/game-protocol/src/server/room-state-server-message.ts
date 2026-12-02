import { ServerMessageType, type ServerMessage } from '../message-types.js';
import {
  parseNumberOrThrow,
  parseStringOrThrow,
  parseWireMessageTypeOrThrow,
} from '../parse-utilities.js';
import { ServerWireMessage } from './server-wire-message.js';

export class RoomStateServerMessage extends ServerWireMessage {
  readonly type = ServerMessageType.RoomState;

  constructor(
    readonly roomId: string,
    readonly revision: number,
  ) {
    super();
  }

  static parse(record: Record<string, unknown>): RoomStateServerMessage {
    parseWireMessageTypeOrThrow(record, ServerMessageType.RoomState, 'RoomStateServerMessage');
    const roomId = parseStringOrThrow(
      record['roomId'],
      'Room state message field "roomId" must be a string',
    );
    const revision = parseNumberOrThrow(
      record['revision'],
      'Room state message field "revision" must be a number',
    );
    return new RoomStateServerMessage(roomId, revision);
  }

  toWire(): ServerMessage {
    return {
      type: ServerMessageType.RoomState,
      roomId: this.roomId,
      revision: this.revision,
    };
  }
}
