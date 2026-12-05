import type { MatchSnapshotWire } from '../client/parse-match-snapshot-wire.js';
import { ServerMessageType } from '../message-types.js';
import type { MatchSnapshotServerMessageWire } from '../client/parse-match-snapshot-server-message-wire.js';
import { ServerWireMessage } from './server-wire-message.js';

export class MatchSnapshotServerMessage extends ServerWireMessage {
  readonly type = ServerMessageType.MatchSnapshot;

  constructor(
    readonly roomId: string,
    readonly snapshot: MatchSnapshotWire,
  ) {
    super();
  }

  static fromWire(wire: MatchSnapshotServerMessageWire): MatchSnapshotServerMessage {
    if (wire.type !== ServerMessageType.MatchSnapshot) {
      throw new Error('MatchSnapshotServerMessage.fromWire expects type "match_snapshot"');
    }
    return new MatchSnapshotServerMessage(wire.roomId, wire.snapshot);
  }

  toWire(): MatchSnapshotServerMessageWire {
    return {
      type: ServerMessageType.MatchSnapshot,
      roomId: this.roomId,
      snapshot: this.snapshot,
    };
  }
}
