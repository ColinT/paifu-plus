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

export type { MeldPublic, OpenMeldPublic, AnkanMeldPublic } from './meld-public.js';
export type { PlayerPublic } from './parse-player-public.js';
export type { KyokuPublic, KyokuLastDiscard } from './parse-kyoku-public.js';
export type { MatchSnapshot } from './parse-match-snapshot.js';

export type { PingClientMessage } from './parse-ping-client-message.js';
export type { JoinRoomClientMessage } from './parse-join-room-client-message.js';
export type { GameActionClientMessage } from './parse-game-action-client-message.js';

export type { PongServerMessage } from './parse-pong-server-message.js';
export type { HelloServerMessage } from './parse-hello-server-message.js';
export type { RoomStateServerMessage } from './parse-room-state-server-message.js';
export type { MatchSnapshotServerMessage } from './parse-match-snapshot-server-message.js';
export type { ActionRejectedServerMessage } from './parse-action-rejected-server-message.js';
export type { ProtocolErrorServerMessage } from './parse-protocol-error-server-message.js';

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
export type ClientMessage = PingClientMessage | JoinRoomClientMessage | GameActionClientMessage;

/** JSON on the wire from game-server → client. */
export type ServerMessage =
  | PongServerMessage
  | HelloServerMessage
  | RoomStateServerMessage
  | MatchSnapshotServerMessage
  | ActionRejectedServerMessage
  | ProtocolErrorServerMessage;
