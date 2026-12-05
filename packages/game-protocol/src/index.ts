/**
 * Shared WebSocket contract between mahjong-web and game-server.
 */

export {
  ClientMessageType,
  ServerMessageType,
  type ClientMessage,
  type GameAction,
  type GameActionClientMessage,
  type HelloServerMessage,
  type JoinRoomClientMessage,
  type HandEndPublic,
  type HandEndWinPublic,
  type HandEndYakuLine,
  type KyokuLastDiscard,
  type KyokuPublic,
  type MeldPublic,
  type OpenMeldPublic,
  type AnkanMeldPublic,
  type PlayerPublic,
  type MatchSnapshot,
  type MatchSnapshotServerMessage,
  type ActionRejectedServerMessage,
  type ProtocolErrorServerMessage,
  type PingClientMessage,
  type PongServerMessage,
  type RoomStateServerMessage,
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
export { parseGameAction } from './game-action.js';
export { parseMatchSnapshot } from './parse-match-snapshot.js';
export { parseHandEndPublic } from './parse-hand-end-public.js';

export { encodeJson } from './encode-json.js';

export { parseClientMessage } from './parse-client-message.js';
export { parseServerMessage } from './parse-server-message.js';

export { parseClientMessage as getClientMessage } from './parse-client-message.js';
export { parseServerMessage as getServerMessage } from './parse-server-message.js';
