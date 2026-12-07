/**
 * Minimal match kernel for draw/discard demo. Scoring, yaku, and full riichi engine:
 * branch `feat/riichi-core-scoring-restore`.
 *
 * Tiles are opaque {@link TileId} strings; rulesets own catalog contents and semantics.
 */

export type { TileDefinition, TileId } from './tile-definition.js';
export { TileCatalog, getTileCatalogWireLabels } from './tile-catalog.js';
export type { MatchTileset } from './match-tileset.js';
export { ChiitoitsuMode, defaultChiitoitsuMode, type ChiitoitsuModeId } from './chiitoitsu-mode.js';
export { bindPlayerIds } from './bind-player-ids.js';
export type { MatchRuleset } from './match-ruleset.js';

export * from './seat.js';
export type { DeclaredAnkanMeld, DeclaredMeld, OpenDeclaredMeld } from './meld.js';
export { meldTileCount, toMeld } from './meld.js';
export { drawFromWall, shuffleWall, sortHand } from './wall.js';
export {
  canOfferTedashiDiscard,
  canOfferTsumogiriDiscard,
  removeDiscardedTile,
  validateDiscardSource,
} from './discard-source-validation.js';
export type { PlayerAction, LegalAction, ActionResult } from './actions.js';
export * from './player-state.js';
export type { ExhaustiveDrawProgress, KyokuState } from './kyoku-state.js';
export { roundWindSeat } from './kyoku-state.js';
export { seededRandom } from './seeded-random.js';
export { buildMatchSnapshotFromRecord, originalSeatFromWireSeat } from './snapshot.js';
export { toKyoku } from './to-kyoku.js';
export type { HandEndSummary, HandEndWinScoring, HandEndYakuLine } from './hand-end-summary.js';
export { toHandEnd } from './hand-end-summary.js';
export { gameActionFromWire, gameActionToWire, type TileGameAction } from './wire-game-action.js';
export { tileToWire, tileFromWire, wireTiles, wireTile } from './wire-tile.js';
export type { MatchRecord } from './match-log/match-record.js';
export type {
  ApplyPlayerActionResult,
  MatchEnginePolicy,
  StartMatchParams,
  StartMatchResult,
} from './match-log/match-engine-policy.js';
export { AbortiveDrawKind, KyokuEventKind } from './match-log/kyoku-event-kind.js';
export { type DealKyokuEvent, type KyokuEvent, latestDealEvent } from './match-log/kyoku-event.js';
export {
  OriginalSeat,
  ORIGINAL_SEATS_COMPASS_ORDER,
  KYOKU_SEATS_TURN_ORDER,
  KyokuSeat,
  kyokuSeatToOriginalSeat,
  originalSeatOrdinal,
  originalSeatToKyokuSeat,
  originalSeatToSeatIndex,
  seatIndexToOriginalSeat,
} from './seats/index.js';
export { nextSeat } from './seat.js';
