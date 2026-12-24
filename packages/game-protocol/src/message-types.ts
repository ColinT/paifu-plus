export { DiscardSource } from './discard-source.js';
export { GameActionKind } from './game-action-kind.js';
export { MatchGamePhase } from './match-game-phase.js';
export { RoomSeatKind } from './room-seat-kind.js';

export enum ClientMessageType {
  Authenticate = 'authenticate',
  Ping = 'ping',
  CreateRoom = 'create_room',
  JoinRoom = 'join_room',
  LeaveRoom = 'leave_room',
  SetReady = 'set_ready',
  CancelReady = 'cancel_ready',
  AssignCpu = 'assign_cpu',
  UnassignCpu = 'unassign_cpu',
  KickPlayer = 'kick_player',
  StartMatch = 'start_match',
  GameAction = 'game_action',
  DismissHandEnd = 'dismiss_hand_end',
}

export enum ServerMessageType {
  Pong = 'pong',
  Hello = 'hello',
  Authenticated = 'authenticated',
  RoomState = 'room_state',
  MatchSnapshot = 'match_snapshot',
  RoomKicked = 'room_kicked',
  ActionRejected = 'action_rejected',
  ProtocolError = 'protocol_error',
}

export type { GameAction } from './game-action.js';

export type { HandEnd, HandEndRonWinner, HandEndWin, HandEndYakuLine } from './parse-hand-end.js';
export { Yaku } from './yaku.js';

export type { Meld } from './meld.js';
export { MeldedTileOrigin } from './melded-tile.js';
export type { MeldedTile } from './melded-tile.js';
export type { Player } from './parse-player.js';
export type { Kyoku, KyokuLastDiscard, KyokuDiceRoll, KyokuWallBreak } from './parse-kyoku.js';
export type { MatchSnapshot } from './parse-match-snapshot.js';

export type { AuthenticateClientMessage } from './parse-authenticate-client-message.js';
export type { PingClientMessage } from './parse-ping-client-message.js';
export type { CreateRoomClientMessage } from './parse-create-room-client-message.js';
export type { JoinRoomClientMessage } from './parse-join-room-client-message.js';
export type { LeaveRoomClientMessage } from './parse-leave-room-client-message.js';
export type { SetReadyClientMessage } from './parse-set-ready-client-message.js';
export type { CancelReadyClientMessage } from './parse-cancel-ready-client-message.js';
export type { AssignCpuClientMessage } from './parse-assign-cpu-client-message.js';
export type { UnassignCpuClientMessage } from './parse-unassign-cpu-client-message.js';
export type { KickPlayerClientMessage } from './parse-kick-player-client-message.js';
export type { StartMatchClientMessage } from './parse-start-match-client-message.js';
export type { GameActionClientMessage } from './parse-game-action-client-message.js';
export type { DismissHandEndClientMessage } from './parse-dismiss-hand-end-client-message.js';

export type { PongServerMessage } from './parse-pong-server-message.js';
export type { HelloServerMessage } from './parse-hello-server-message.js';
export type { AuthenticatedServerMessage } from './parse-authenticated-server-message.js';
export type { RoomStateServerMessage } from './parse-room-state-server-message.js';
export type { MatchSnapshotServerMessage } from './parse-match-snapshot-server-message.js';
export type { RoomKickedServerMessage } from './parse-room-kicked-server-message.js';
export type { ActionRejectedServerMessage } from './parse-action-rejected-server-message.js';
export type { ProtocolErrorServerMessage } from './parse-protocol-error-server-message.js';
export type { RoomSeatState } from './parse-room-seat-state.js';

import type { AssignCpuClientMessage } from './parse-assign-cpu-client-message.js';
import type { AuthenticateClientMessage } from './parse-authenticate-client-message.js';
import type { CancelReadyClientMessage } from './parse-cancel-ready-client-message.js';
import type { CreateRoomClientMessage } from './parse-create-room-client-message.js';
import type { DismissHandEndClientMessage } from './parse-dismiss-hand-end-client-message.js';
import type { GameActionClientMessage } from './parse-game-action-client-message.js';
import type { JoinRoomClientMessage } from './parse-join-room-client-message.js';
import type { KickPlayerClientMessage } from './parse-kick-player-client-message.js';
import type { LeaveRoomClientMessage } from './parse-leave-room-client-message.js';
import type { PingClientMessage } from './parse-ping-client-message.js';
import type { SetReadyClientMessage } from './parse-set-ready-client-message.js';
import type { StartMatchClientMessage } from './parse-start-match-client-message.js';
import type { UnassignCpuClientMessage } from './parse-unassign-cpu-client-message.js';
import type { ActionRejectedServerMessage } from './parse-action-rejected-server-message.js';
import type { AuthenticatedServerMessage } from './parse-authenticated-server-message.js';
import type { HelloServerMessage } from './parse-hello-server-message.js';
import type { MatchSnapshotServerMessage } from './parse-match-snapshot-server-message.js';
import type { PongServerMessage } from './parse-pong-server-message.js';
import type { ProtocolErrorServerMessage } from './parse-protocol-error-server-message.js';
import type { RoomKickedServerMessage } from './parse-room-kicked-server-message.js';
import type { RoomStateServerMessage } from './parse-room-state-server-message.js';

/** JSON on the wire from client → game-server. */
export type ClientMessage =
  | AuthenticateClientMessage
  | PingClientMessage
  | CreateRoomClientMessage
  | JoinRoomClientMessage
  | LeaveRoomClientMessage
  | SetReadyClientMessage
  | CancelReadyClientMessage
  | AssignCpuClientMessage
  | UnassignCpuClientMessage
  | KickPlayerClientMessage
  | StartMatchClientMessage
  | GameActionClientMessage
  | DismissHandEndClientMessage;

/** JSON on the wire from game-server → client. */
export type ServerMessage =
  | PongServerMessage
  | HelloServerMessage
  | AuthenticatedServerMessage
  | RoomStateServerMessage
  | MatchSnapshotServerMessage
  | RoomKickedServerMessage
  | ActionRejectedServerMessage
  | ProtocolErrorServerMessage;
