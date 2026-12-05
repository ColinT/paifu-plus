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

export type { GameActionWire } from './game-action-wire.js';

export type {
  HandEndPublicWire,
  HandEndWinPublicWire,
  HandEndYakuLineWire,
} from './parse-hand-end-public-wire.js';

export type { PlayerPublicWire } from './client/parse-player-public-wire.js';
export type { KyokuPublicWire, KyokuLastDiscardWire } from './client/parse-kyoku-public-wire.js';
export type { MatchSnapshotWire } from './client/parse-match-snapshot-wire.js';

export type { PingClientMessageWire } from './client/parse-ping-client-message-wire.js';
export type { JoinRoomClientMessageWire } from './client/parse-join-room-client-message-wire.js';
export type { GameActionClientMessageWire } from './client/parse-game-action-client-message-wire.js';

export type { PongServerMessageWire } from './server/parse-pong-server-message-wire.js';
export type { HelloServerMessageWire } from './server/parse-hello-server-message-wire.js';
export type { RoomStateServerMessageWire } from './server/parse-room-state-server-message-wire.js';
export type { MatchSnapshotServerMessageWire } from './client/parse-match-snapshot-server-message-wire.js';
export type { ActionRejectedServerMessageWire } from './server/parse-action-rejected-server-message-wire.js';
export type { ProtocolErrorServerMessageWire } from './server/parse-protocol-error-server-message-wire.js';

import type { GameActionClientMessageWire } from './client/parse-game-action-client-message-wire.js';
import type { JoinRoomClientMessageWire } from './client/parse-join-room-client-message-wire.js';
import type { MatchSnapshotServerMessageWire } from './client/parse-match-snapshot-server-message-wire.js';
import type { PingClientMessageWire } from './client/parse-ping-client-message-wire.js';
import type { ActionRejectedServerMessageWire } from './server/parse-action-rejected-server-message-wire.js';
import type { HelloServerMessageWire } from './server/parse-hello-server-message-wire.js';
import type { PongServerMessageWire } from './server/parse-pong-server-message-wire.js';
import type { ProtocolErrorServerMessageWire } from './server/parse-protocol-error-server-message-wire.js';
import type { RoomStateServerMessageWire } from './server/parse-room-state-server-message-wire.js';

/** JSON on the wire from client → game-server. */
export type ClientMessage =
  PingClientMessageWire | JoinRoomClientMessageWire | GameActionClientMessageWire;

/** JSON on the wire from game-server → client. */
export type ServerMessage =
  | PongServerMessageWire
  | HelloServerMessageWire
  | RoomStateServerMessageWire
  | MatchSnapshotServerMessageWire
  | ActionRejectedServerMessageWire
  | ProtocolErrorServerMessageWire;
