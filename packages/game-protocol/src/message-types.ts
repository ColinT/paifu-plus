export enum ClientMessageType {
  Ping = 'ping',
  CreateRoom = 'create_room',
  JoinRoom = 'join_room',
  LeaveRoom = 'leave_room',
  DisbandRoom = 'disband_room',
  SetReady = 'set_ready',
  CancelReady = 'cancel_ready',
}

export enum ServerMessageType {
  Pong = 'pong',
  Hello = 'hello',
  RoomState = 'room_state',
  RoomDisbanded = 'room_disbanded',
  ActionRejected = 'action_rejected',
  ProtocolError = 'protocol_error',
}

export type { PingClientMessage } from './parse-ping-client-message.js';
export type { CreateRoomClientMessage } from './parse-create-room-client-message.js';
export type { JoinRoomClientMessage } from './parse-join-room-client-message.js';
export type { LeaveRoomClientMessage } from './parse-leave-room-client-message.js';
export type { DisbandRoomClientMessage } from './parse-disband-room-client-message.js';
export type { SetReadyClientMessage } from './parse-set-ready-client-message.js';
export type { CancelReadyClientMessage } from './parse-cancel-ready-client-message.js';

export type { PongServerMessage } from './parse-pong-server-message.js';
export type { HelloServerMessage } from './parse-hello-server-message.js';
export type { RoomStateServerMessage } from './parse-room-state-server-message.js';
export type { RoomDisbandedServerMessage } from './parse-room-disbanded-server-message.js';
export type { ActionRejectedServerMessage } from './parse-action-rejected-server-message.js';
export type { ProtocolErrorServerMessage } from './parse-protocol-error-server-message.js';
export type { RoomSeatState } from './parse-room-seat-state.js';

import type { CancelReadyClientMessage } from './parse-cancel-ready-client-message.js';
import type { CreateRoomClientMessage } from './parse-create-room-client-message.js';
import type { DisbandRoomClientMessage } from './parse-disband-room-client-message.js';
import type { JoinRoomClientMessage } from './parse-join-room-client-message.js';
import type { LeaveRoomClientMessage } from './parse-leave-room-client-message.js';
import type { PingClientMessage } from './parse-ping-client-message.js';
import type { SetReadyClientMessage } from './parse-set-ready-client-message.js';
import type { ActionRejectedServerMessage } from './parse-action-rejected-server-message.js';
import type { HelloServerMessage } from './parse-hello-server-message.js';
import type { PongServerMessage } from './parse-pong-server-message.js';
import type { ProtocolErrorServerMessage } from './parse-protocol-error-server-message.js';
import type { RoomDisbandedServerMessage } from './parse-room-disbanded-server-message.js';
import type { RoomStateServerMessage } from './parse-room-state-server-message.js';

/** JSON on the wire from client → game-server. */
export type ClientMessage =
  | PingClientMessage
  | CreateRoomClientMessage
  | JoinRoomClientMessage
  | LeaveRoomClientMessage
  | DisbandRoomClientMessage
  | SetReadyClientMessage
  | CancelReadyClientMessage;

/** JSON on the wire from game-server → client. */
export type ServerMessage =
  | PongServerMessage
  | HelloServerMessage
  | RoomStateServerMessage
  | RoomDisbandedServerMessage
  | ActionRejectedServerMessage
  | ProtocolErrorServerMessage;
