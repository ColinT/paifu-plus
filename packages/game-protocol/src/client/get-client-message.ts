import { ClientMessageType } from '../message-types.js';
import type { ClientWireMessage } from './client-wire-message.js';
import { parseClientMessageWire } from './parse-client-message-wire.js';
import { GameActionClientMessage } from './game-action-client-message.js';
import { JoinRoomClientMessage } from './join-room-client-message.js';
import { PingClientMessage } from './ping-client-message.js';

export function getClientMessage(raw: unknown): ClientWireMessage {
  const wire = parseClientMessageWire(raw);
  switch (wire.type) {
    case ClientMessageType.Ping:
      return PingClientMessage.fromWire(wire);
    case ClientMessageType.JoinRoom:
      return JoinRoomClientMessage.fromWire(wire);
    case ClientMessageType.GameAction:
      return GameActionClientMessage.fromWire(wire);
  }
}
