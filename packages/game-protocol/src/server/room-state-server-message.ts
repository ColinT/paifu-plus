import { ServerMessageType, type ServerMessage } from '../message-types.js';
import { isRecord } from '../wire.js';
import { ServerWireMessage } from './server-wire-message.js';

export class RoomStateServerMessage extends ServerWireMessage {
  readonly type = ServerMessageType.RoomState;

  constructor(
    readonly roomId: string,
    readonly revision: number,
  ) {
    super();
  }

  static parse(raw: unknown): RoomStateServerMessage | undefined {
    if (!isRecord(raw) || raw['type'] !== ServerMessageType.RoomState) {
      return undefined;
    }
    const roomId = raw['roomId'];
    const revision = raw['revision'];
    if (typeof roomId !== 'string' || typeof revision !== 'number') {
      return undefined;
    }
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
