/**
 * Shared WebSocket contract between mahjong-web and game-server.
 */

export {
  ClientMessageType,
  ServerMessageType,
  RoomSeatKind,
  type ClientMessage,
  type GameAction,
  type GameActionClientMessage,
  type HelloServerMessage,
  type AuthenticateClientMessage,
  type AuthenticatedServerMessage,
  type CreateRoomClientMessage,
  type AssignCpuClientMessage,
  type UnassignCpuClientMessage,
  type KickPlayerClientMessage,
  type StartMatchClientMessage,
  type JoinRoomClientMessage,
  type LeaveRoomClientMessage,
  type SetReadyClientMessage,
  type CancelReadyClientMessage,
  type HandEnd,
  type HandEndWin,
  type HandEndYakuLine,
  type KyokuLastDiscard,
  type KyokuDiceRoll,
  type KyokuWallBreak,
  type Kyoku,
  type Meld,
  MeldedTileOrigin,
  type MeldedTile,
  type Player,
  type MatchSnapshot,
  type MatchSnapshotServerMessage,
  type RoomKickedServerMessage,
  type ActionRejectedServerMessage,
  type ProtocolErrorServerMessage,
  type PingClientMessage,
  type PongServerMessage,
  type RoomStateServerMessage,
  type RoomSeatState,
  type ServerMessage,
} from './message-types.js';

export { MatchGamePhase } from './match-game-phase.js';
export { MatchSnapshotHandKind } from './match-snapshot-hand-kind.js';
export { ConcealedTileVisibility } from './concealed-tile-visibility.js';
export type { ConcealedTileWire } from './concealed-tile-wire.js';
export { WallTileStackPosition } from './wall-tile-stack-position.js';
export type { KyokuWall, KyokuWallTile } from './kyoku-wall.js';
export { parseKyokuWall } from './parse-kyoku-wall.js';
export {
  concealedTilesAllHidden,
  concealedTilesAllShown,
  parseConcealedTileWire,
} from './concealed-tile-wire.js';
export { parseMeldedTile } from './melded-tile.js';
export type {
  MatchSnapshotHand,
  MatchSnapshotHandAbsent,
  MatchSnapshotHandShown,
} from './parse-match-snapshot-hand.js';
export type {
  EmptySnapshotSeatState,
  OccupiedSnapshotSeatState,
  SnapshotSeatState,
} from './parse-match-snapshot-seat-state.js';
export { CpuCharacterId } from './cpu-character-id.js';
export { KyokuTurnPhase } from './kyoku-turn-phase.js';
export { ExhaustiveDrawDeclarationMode } from './exhaustive-draw-declaration-mode.js';
export { OriginalSeatAssignmentMode } from './original-seat-assignment-mode.js';
export { OriginalSeatRandomizationMethod } from './original-seat-randomization-method.js';
export { RiichiInPlayDiscardMode } from './riichi-in-play-discard-mode.js';
export { ExhaustiveDrawDeclarationStatus } from './exhaustive-draw-declaration-status.js';
export { HandEndKind } from './hand-end-kind.js';
export { HandEndPaymentKind } from './hand-end-payment-kind.js';
export { HandEndPaymentParticipant } from './hand-end-payment-participant.js';
export type { HandEndPayment, HandEndPaymentParty } from './parse-hand-end-payment.js';
export type { HandEndRonWinner, HandEndSettlement } from './parse-hand-end.js';
export type { MatchSnapshotHandEndReview } from './parse-match-snapshot-hand-end-review.js';
export { Yaku } from './yaku.js';
export { getYakuRomanizedName } from './get-yaku-romanized-name.js';
export type { HandEndWinReveal } from './parse-hand-end-win-reveal.js';
export { Wind } from './wind.js';
export {
  WINDS_IN_COMPASS_SEAT_ORDER,
  getRoundHandDisplayNumber,
  getRoundWindForRoundIndex,
  getSeatWindForOriginalSeat,
  getWindCompassLetter,
  getWindDisplayLabel,
  getWindDisplayLabelForCompassSeatIndex,
  getWindForCompassSeatIndex,
} from './compass-wind.js';
export { MeldKind } from './meld-kind.js';
export { getExpectedMeldTileCount, getExpectedMeldedTileOriginCounts } from './meld.js';
export { GameActionKind } from './game-action-kind.js';
export { DiscardSource } from './discard-source.js';
export { OriginalSeat, ORIGINAL_SEATS_COMPASS_ORDER } from './original-seat.js';
export { parseOriginalSeat } from './parse-original-seat.js';
export { getTileDisplayLabel, TileId } from '@paifu/tiles';
export type { WireTileId, TileCatalogMembership } from './parse-tile-id.js';
export {
  getTileCatalogMembership,
  parseWireTileCatalog,
  parseWireTileId,
  parseWireTileIdInCatalog,
} from './parse-tile-id.js';
export { ProtocolErrorCode } from './protocol-error-code.js';
export { parseGameAction, parseGameActionInCatalog } from './game-action.js';
export type { GameActionCandidateTile, GameActionMeldTile } from './game-action-meld-tile.js';
export { parseMatchSnapshot } from './parse-match-snapshot.js';
export { parseHandEnd, parseHandEndInCatalog } from './parse-hand-end.js';
export {
  parseKyoku,
  getIsAwaitingDiscardAfterCallForSeat,
  getLatestDiscardOrCallLocationForKyoku,
  LatestDiscardOrCallLocationKind,
  type LatestDiscardOrCallLocation,
} from './parse-kyoku.js';
export { parsePlayer } from './parse-player.js';
export { PlayerRiichiDeclaration, isPlayerInRiichi } from './player-riichi-declaration.js';

export { getSentenceCaseUserMessage } from './get-sentence-case-user-message.js';

export { encodeJson } from './encode-json.js';

export { parseClientMessage } from './parse-client-message.js';
export { parseServerMessage } from './parse-server-message.js';
