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
  type KyokuLastDiscardWire,
  type KyokuPublicWire,
  type PlayerPublicWire,
  type MatchSnapshot,
  type MatchSnapshotServerMessageWire,
  type ActionRejectedServerMessageWire,
  type ProtocolErrorServerMessageWire,
  type PingClientMessageWire,
  type PongServerMessageWire,
  type RoomStateServerMessageWire,
  type ServerMessage,
} from './message-types.js';

export { MatchGamePhase } from './match-game-phase.js';
export { KyokuTurnPhase } from './kyoku-turn-phase.js';
export { ExhaustiveDrawDeclarationMode } from './exhaustive-draw-declaration-mode.js';
export { ExhaustiveDrawDeclarationStatus } from './exhaustive-draw-declaration-status.js';
export { HandEndKind } from './hand-end-kind.js';
export { MeldKind } from './meld-kind.js';
export { GameActionKind } from './game-action-kind.js';
export { DiscardSource } from './discard-source.js';
export { ProtocolErrorCode } from './protocol-error-code.js';
export { parseGameActionWire } from './game-action-wire.js';
export { parseMatchSnapshot } from './client/parse-match-snapshot-wire.js';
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

export { parseClientMessageWire as getClientMessage } from './client/parse-client-message-wire.js';
export { parseServerMessageWire as getServerMessage } from './server/parse-server-message-wire.js';
