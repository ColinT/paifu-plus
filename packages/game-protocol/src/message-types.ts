export { DiscardSource } from './discard-source.js';
export { GameActionKind } from './game-action-kind.js';
export { MatchGamePhase } from './match-game-phase.js';

export enum ClientMessageType {
  Ping = 'ping',
  CreateRoom = 'create_room',
  JoinRoom = 'join_room',
  AssignCpu = 'assign_cpu',
  GameAction = 'game_action',
}

export enum ServerMessageType {
  Pong = 'pong',
  Hello = 'hello',
  RoomState = 'room_state',
  MatchSnapshot = 'match_snapshot',
  ActionRejected = 'action_rejected',
  ProtocolError = 'protocol_error',
}

export type { GameAction } from './game-action.js';

export type { HandEnd, HandEndWin, HandEndYakuLine } from './parse-hand-end.js';
export { Yaku } from './yaku.js';

export type { Meld, OpenMeld, AnkanMeld } from './meld.js';
export type { Player } from './parse-player.js';
export type { Kyoku, KyokuLastDiscard } from './parse-kyoku.js';
export type { MatchSnapshot } from './parse-match-snapshot.js';

export { RoomLobbySeatKind } from './room-lobby-seat-kind.js';
export type { PingClientMessage } from './parse-ping-client-message.js';
export type { CreateRoomClientMessage } from './parse-create-room-client-message.js';
export type { JoinRoomClientMessage } from './parse-join-room-client-message.js';
export type { AssignCpuClientMessage } from './parse-assign-cpu-client-message.js';
export type { GameActionClientMessage } from './parse-game-action-client-message.js';

export type { PongServerMessage } from './parse-pong-server-message.js';
export type { HelloServerMessage } from './parse-hello-server-message.js';
export type { RoomStateServerMessage } from './parse-room-state-server-message.js';
export type { MatchSnapshotServerMessage } from './parse-match-snapshot-server-message.js';
export type { ActionRejectedServerMessage } from './parse-action-rejected-server-message.js';
export type { ProtocolErrorServerMessage } from './parse-protocol-error-server-message.js';

import type { AssignCpuClientMessage } from './parse-assign-cpu-client-message.js';
import type { CreateRoomClientMessage } from './parse-create-room-client-message.js';
import type { GameActionClientMessage } from './parse-game-action-client-message.js';
import type { JoinRoomClientMessage } from './parse-join-room-client-message.js';
import type { MatchSnapshotServerMessage } from './parse-match-snapshot-server-message.js';
import type { PingClientMessage } from './parse-ping-client-message.js';
import type { ActionRejectedServerMessage } from './parse-action-rejected-server-message.js';
import type { HelloServerMessage } from './parse-hello-server-message.js';
import type { PongServerMessage } from './parse-pong-server-message.js';
import type { ProtocolErrorServerMessage } from './parse-protocol-error-server-message.js';
import type { RoomStateServerMessage } from './parse-room-state-server-message.js';

/** JSON on the wire from client → game-server. */
export type ClientMessage =
  | PingClientMessage
  | CreateRoomClientMessage
  | JoinRoomClientMessage
  | AssignCpuClientMessage
  | GameActionClientMessage;

/** JSON on the wire from game-server → client. */
export type ServerMessage =
  | PongServerMessage
  | HelloServerMessage
  | RoomStateServerMessage
  | MatchSnapshotServerMessage
  | ActionRejectedServerMessage
  | ProtocolErrorServerMessage;
