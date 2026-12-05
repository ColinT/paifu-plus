/**
 * Shared WebSocket contract between mahjong-web and game-server.
 */

export {
  ClientMessageType,
  ServerMessageType,
  type ClientMessage,
  type GameActionWire,
  type GameActionClientMessageWire,
  type HelloServerMessageWire,
  type JoinRoomClientMessageWire,
  type HandEndPublicWire,
  type HandEndWinPublicWire,
  type HandEndYakuLineWire,
  type MatchSnapshotWire,
  type MatchSnapshotServerMessageWire,
  type ActionRejectedServerMessageWire,
  type ProtocolErrorServerMessageWire,
  type PingClientMessageWire,
  type PongServerMessageWire,
  type RoomStateServerMessageWire,
  type ServerMessage,
} from './message-types.js';

export { MatchGamePhase, MATCH_GAME_PHASE_VALUES } from './match-game-phase.js';
export { KyokuTurnPhase, KYOKU_TURN_PHASE_VALUES } from './kyoku-turn-phase.js';
export { HandEndKind, HAND_END_KIND_VALUES } from './hand-end-kind.js';
export { MeldKind, MELD_KIND_VALUES } from './meld-kind.js';
export { GameActionKind, GAME_ACTION_KIND_VALUES } from './game-action-kind.js';
export { DiscardSource, DISCARD_SOURCE_VALUES } from './discard-source.js';
export { ProtocolErrorCode, PROTOCOL_ERROR_CODE_VALUES } from './protocol-error-code.js';
export { parseGameActionWire } from './game-action-wire.js';
export { parseMatchSnapshotWire } from './client/parse-match-snapshot-wire.js';
export { parseHandEndPublicWire } from './parse-hand-end-public-wire.js';

export { getEncodedWire } from './wire.js';

export {
  parseClientMessageWire,
  type ClientMessageWire,
} from './client/parse-client-message-wire.js';
export {
  parseServerMessageWire,
  type ServerMessageWire,
} from './server/parse-server-message-wire.js';

export { ClientWireMessage } from './client/client-wire-message.js';
export { PingClientMessage } from './client/ping-client-message.js';
export { JoinRoomClientMessage } from './client/join-room-client-message.js';
export { GameActionClientMessage } from './client/game-action-client-message.js';
export { getClientMessage } from './client/get-client-message.js';

export { ServerWireMessage } from './server/server-wire-message.js';
export { PongServerMessage } from './server/pong-server-message.js';
export { HelloServerMessage } from './server/hello-server-message.js';
export { RoomStateServerMessage } from './server/room-state-server-message.js';
export { MatchSnapshotServerMessage } from './server/match-snapshot-server-message.js';
export { ActionRejectedServerMessage } from './server/action-rejected-server-message.js';
export { ProtocolErrorServerMessage } from './server/protocol-error-server-message.js';
export { getServerMessage } from './server/get-server-message.js';
