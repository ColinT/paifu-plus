/**
 * Minimal match kernel for draw/discard demo. Scoring, yaku, and full riichi engine:
 * branch `feat/riichi-core-scoring-restore`.
 *
 * Tiles are opaque {@link TileId} enum members; rulesets own catalog contents and semantics.
 */

export { TileId } from '@paifu/tiles';
export { TileCatalog } from './tile-catalog.js';
export { getStandardKanCompleteHandSizeForMelds } from './complete-hand-size.js';
export type { MatchTileset } from './match-tileset.js';
export { getMatchTileset } from './get-match-tileset.js';
export { ChiitoitsuMode, defaultChiitoitsuMode, type ChiitoitsuModeId } from './chiitoitsu-mode.js';
export { bindPlayerIds } from './bind-player-ids.js';
export type { MatchRuleset } from './match-ruleset.js';
export type { CpuDecisionProfile } from './cpu-decision-profile.js';
export type { AgariYakuDefinition } from './agari-yaku-definition.js';
export type { ChiSequenceTriple } from './chi-sequence-triple.js';
export type {
  EndKyokuMatchContinuation,
  EndKyokuMatchContinuationContext,
  MatchNextKyokuDealParams,
} from './end-kyoku-match-continuation.js';
export {
  OpenCallMeldPreviewContextKind,
  createAbsentOpenCallMeldPreviewContext,
  createClaimWindowOpenCallMeldPreviewContext,
  type OpenCallMeldPreviewContext,
} from './open-call-meld-preview-context.js';
export type { MatchOpenCallPolicy } from './match-open-call-policy.js';
export { OpenCallTilePlacementMode } from './open-call-tile-placement-mode.js';
export {
  MatchSeatBindingKind,
  mapMatchSeatBindings,
  type MatchSeatBinding,
  type MatchSeatBindings,
} from './match-seat-binding.js';
export {
  assertOriginalSeatByLobbyChairIndexIsPermutation,
  getIdentityOriginalSeatByLobbyChairIndex,
  getLobbyChairIndexForOriginalSeat,
  getOriginalSeatForLobbyChairIndex,
  type OriginalSeatByLobbyChairIndex,
} from './match-lobby-original-seat-layout.js';

export { MatchWallPolicyKind, RIICHI_DEAD_WALL_TILE_COUNT } from './match-wall-policy-kind.js';
export { getDeadWallTileCountForWallPolicy } from './match-wall-policy-kind.js';
export {
  createWall,
  createWallFromOrderedWallTiles,
  drawFromWall,
  drawDeadWallTileAtOrderedIndex,
  drawReplacementTileFromWallBack,
  getLiveWallTileCount,
  getOrderedIndexOfDeadWallTile,
  getOrderedIndexOfWallTileAtPerimeterStack,
  getOrderedIndexOfWallTileId,
  getWallDeadWallSegmentTiles,
  getWallDeadWallTileIds,
  getWallLiveTileIds,
  getWallOrderedTileIds,
  getWallTileAtPerimeterStack,
  mapShuffledTileIdsToCanonicalWallTiles,
  refreshDeadWallFlags,
  revealWallTileAtOrderedIndex,
  shuffleWall,
  sortHand,
  WallTilePosition,
  type RulesetSpecialWallSlots,
  type Wall,
  type WallStackTilePosition,
  type WallTile,
} from './wall.js';
export {
  isTedashiDiscardOffered,
  isTsumogiriDiscardOffered,
  removeDiscardedTile,
  validateDiscardSource,
} from './discard-source-validation.js';
export type { PlayerAction, LegalAction, ActionResult } from './actions.js';
export * from './player-state.js';
export { isPlayerInRiichi } from './is-player-in-riichi.js';
export { isPlayerMenzen } from './is-player-menzen.js';
export { isIppatsuLiveForOriginalSeat } from './is-ippatsu-live-for-original-seat.js';
export type { PlayerOpenMeld, PlayerMeldedTile } from './player-open-meld.js';
export { ClaimWindowKind } from './claim-window-kind.js';
export type {
  ExhaustiveDrawProgress,
  KyokuLastDiscard,
  KyokuState,
  KyokuStateShared,
} from './kyoku-state.js';
export {
  LatestDiscardOrCallLocationKind,
  type LatestDiscardOrCallLocation,
} from '@paifu/game-protocol';
export {
  createPendingExhaustiveDrawDeclarations,
  kyokuStateSharedFields,
  roundWindSeat,
} from './kyoku-state.js';
export { seededRandom } from './seeded-random.js';
export { type DiceRoll } from './dice-roll.js';
export { type WallBreak } from './wall-break.js';
export { buildMatchSnapshotFromRecord } from './snapshot.js';
export { getKyokuWallForViewer } from './get-kyoku-wall-for-viewer.js';
export { toKyoku } from './to-kyoku.js';
export type { HandEndSummary, HandEndWinScoring, HandEndYakuLine } from './hand-end-summary.js';
export { toHandEnd } from './hand-end-summary.js';
export {
  gameActionFromWire,
  getGameActionCandidateTilesForSeat,
  isMeldFormingTileGameAction,
  tileGameActionToGameAction,
  tileGameActionToGameActionWithMeldTiles,
  type MeldFormingTileGameAction,
  type TileGameAction,
} from './wire-game-action.js';
export { createKyokuPlayers, mapKyokuPlayers, type KyokuPlayers } from './kyoku-players.js';
export type { MatchContext } from './match-log/match-context.js';
export type { MatchRecord } from './match-log/match-record.js';
export type {
  ApplyPlayerActionResult,
  MatchEnginePolicy,
  StartMatchParams,
  StartMatchResult,
} from './match-log/match-engine-policy.js';
export { AbortiveDrawKind, KyokuEventKind } from './match-log/kyoku-event-kind.js';
export {
  type DealKyokuEvent,
  type DoraRevealedKyokuEvent,
  type KyokuEvent,
  latestDealEvent,
} from './match-log/kyoku-event.js';
export { getKyokuEventsSinceLatestDeal } from './match-log/get-kyoku-events-since-latest-deal.js';
export {
  OriginalSeat,
  ORIGINAL_SEATS_COMPASS_ORDER,
  KYOKU_SEATS_TURN_ORDER,
  KyokuSeat,
  kyokuSeatToOriginalSeat,
  originalSeatOrdinal,
  originalSeatFromCompassIndex,
  getNextOriginalSeat,
  getOriginalSeatsInTurnOrderAfterSeat,
  getOriginalToKyokuSeatMap,
  originalSeatToKyokuSeat,
  kyokuSeatOrdinal,
  getStandardCalledTileSlotIndexForSeatRelation,
  getOpenCallSeatRelation,
  OpenCallSeatRelation,
} from './seats/index.js';
