export { DiscardSource } from './discard-source.js';
export { GameActionKind } from './game-action-kind.js';
export { MatchGamePhase } from './match-game-phase.js';

export enum ClientMessageType {
  Ping = 'ping',
  JoinRoom = 'join_room',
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

export type { HandEndPublic, HandEndWinPublic, HandEndYakuLine } from './parse-hand-end-public.js';

export type { PlayerPublic } from './client/parse-player-public.js';
export type { KyokuPublic, KyokuLastDiscard } from './client/parse-kyoku-public.js';
export type { MatchSnapshot } from './client/parse-match-snapshot.js';

export type { PingClientMessage } from './client/parse-ping-client-message.js';
export type { JoinRoomClientMessage } from './client/parse-join-room-client-message.js';
export type { GameActionClientMessage } from './client/parse-game-action-client-message.js';

export type { PongServerMessage } from './server/parse-pong-server-message.js';
export type { HelloServerMessage } from './server/parse-hello-server-message.js';
export type { RoomStateServerMessage } from './server/parse-room-state-server-message.js';
export type { MatchSnapshotServerMessage } from './client/parse-match-snapshot-server-message.js';
export type { ActionRejectedServerMessage } from './server/parse-action-rejected-server-message.js';
export type { ProtocolErrorServerMessage } from './server/parse-protocol-error-server-message.js';

import type { GameActionClientMessage } from './client/parse-game-action-client-message.js';
import type { JoinRoomClientMessage } from './client/parse-join-room-client-message.js';
import type { MatchSnapshotServerMessage } from './client/parse-match-snapshot-server-message.js';
import type { PingClientMessage } from './client/parse-ping-client-message.js';
import type { ActionRejectedServerMessage } from './server/parse-action-rejected-server-message.js';
import type { HelloServerMessage } from './server/parse-hello-server-message.js';
import type { PongServerMessage } from './server/parse-pong-server-message.js';
import type { ProtocolErrorServerMessage } from './server/parse-protocol-error-server-message.js';
import type { RoomStateServerMessage } from './server/parse-room-state-server-message.js';

/** JSON on the wire from client → game-server. */
export type ClientMessage = PingClientMessage | JoinRoomClientMessage | GameActionClientMessage;

/** JSON on the wire from game-server → client. */
export type ServerMessage =
  | PongServerMessage
  | HelloServerMessage
  | RoomStateServerMessage
  | MatchSnapshotServerMessage
  | ActionRejectedServerMessage
  | ProtocolErrorServerMessage;
