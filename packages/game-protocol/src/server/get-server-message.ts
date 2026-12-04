import { ServerMessageType } from '../message-types.js';
import { HelloServerMessage } from './hello-server-message.js';
import { PongServerMessage } from './pong-server-message.js';
import { ActionRejectedServerMessage } from './action-rejected-server-message.js';
import { MatchSnapshotServerMessage } from './match-snapshot-server-message.js';
import { ProtocolErrorServerMessage } from './protocol-error-server-message.js';
import { RoomStateServerMessage } from './room-state-server-message.js';
import { parseServerMessageWire } from './server-message-wire.js';
import type { ServerWireMessage } from './server-wire-message.js';

export function getServerMessage(raw: unknown): ServerWireMessage {
  const wire = parseServerMessageWire(raw);
  switch (wire.type) {
    case ServerMessageType.Pong:
      return PongServerMessage.fromWire(wire);
    case ServerMessageType.Hello:
      return HelloServerMessage.fromWire(wire);
    case ServerMessageType.RoomState:
      return RoomStateServerMessage.fromWire(wire);
    case ServerMessageType.MatchSnapshot:
      return MatchSnapshotServerMessage.fromWire(wire);
    case ServerMessageType.ActionRejected:
      return ActionRejectedServerMessage.fromWire(wire);
    case ServerMessageType.ProtocolError:
      return ProtocolErrorServerMessage.fromWire(wire);
  }
}
