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
  type CreateRoomClientMessage,
  type AssignCpuClientMessage,
  type JoinRoomClientMessage,
  type HandEnd,
  type HandEndWin,
  type HandEndYakuLine,
  type KyokuLastDiscard,
  type Kyoku,
  type Meld,
  type OpenMeld,
  type AnkanMeld,
  type Player,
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
export { RoomLobbySeatKind } from './room-lobby-seat-kind.js';
export { KyokuTurnPhase } from './kyoku-turn-phase.js';
export { ExhaustiveDrawDeclarationMode } from './exhaustive-draw-declaration-mode.js';
export { ExhaustiveDrawDeclarationStatus } from './exhaustive-draw-declaration-status.js';
export { HandEndKind } from './hand-end-kind.js';
export { Yaku } from './yaku.js';
export { Wind } from './wind.js';
export { MeldKind } from './meld-kind.js';
export { GameActionKind } from './game-action-kind.js';
export { DiscardSource } from './discard-source.js';
export { ProtocolErrorCode } from './protocol-error-code.js';
export { parseGameAction } from './game-action.js';
export { parseMatchSnapshot } from './parse-match-snapshot.js';
export { parseHandEnd } from './parse-hand-end.js';
export { parseMeld, parseMelds } from './meld.js';
export { parseKyoku } from './parse-kyoku.js';
export { parsePlayer } from './parse-player.js';

export { encodeJson } from './encode-json.js';

export { parseClientMessage } from './parse-client-message.js';
export { parseServerMessage } from './parse-server-message.js';

export { parseClientMessage as getClientMessage } from './parse-client-message.js';
export { parseServerMessage as getServerMessage } from './parse-server-message.js';
