/**
 * Physical tiles are {@link Tile} tokens in a per-match {@link TileCatalog}.
 * Scoring uses {@link TileIdentity} / {@link ScoringTile} projections — not the raw deck token alone.
 */

export type { TileDefinition, TileId, TileVariant } from './tile-definition.js';
export {
  Tile,
  STANDARD_RIICHI_34_TILES,
  akaFiveTile,
  honorTile,
  isAkaTile,
  isTile,
  parseTile,
  suitedTile,
} from './tile.js';
export {
  Honor,
  Suit,
  TileIdentity,
  TILE_IDENTITIES_ORDERED,
  DRAGON_TILE_IDENTITIES,
  HONOR_TILE_IDENTITIES,
  TERMINAL_TILE_IDENTITIES,
  WIND_TILE_IDENTITIES,
  compareTileIdentities,
  fourPlayerStandardDoraSuccessor,
  honorIdentity,
  identitiesEqual,
  isHonorIdentity,
  isTerminalIdentity,
  isTerminalOrHonorIdentity,
  suitedIdentity,
} from './tile-identity.js';
export type { ScoringShapePolicy } from './scoring-shape-policy.js';
export { DoraScheme, type DoraSchemeId, doraScoringTileFromIndicator } from './dora.js';
export {
  TileCatalog,
  honorDefinition,
  standardHonorId,
  standardSuitedId,
  suitedDefinition,
} from './tile-catalog.js';
export type { MatchTileset } from './match-tileset.js';
export {
  ladderYonmaRiichiTileset,
  yonmaRiichi136Tileset,
  yonmaRiichiCatalogDefinitions,
  yonmaRiichiWallMultiset,
} from './tileset-presets/yonma-riichi.js';
export { tileToWire, tileFromWire, wireTiles, wireTile } from './wire-tile.js';

export * from './seat.js';
export type { DeclaredAnkanMeld, DeclaredMeld, OpenDeclaredMeld } from './meld.js';
export { meldTileCount, toMeld } from './meld.js';
export { drawFromWall, shuffleWall, sortHand } from './wall.js';
export type { PlayerAction, LegalAction, ActionResult } from './actions.js';
export * from './player-state.js';
export type { ExhaustiveDrawProgress, KyokuState } from './kyoku-state.js';
export { roundWindSeat } from './kyoku-state.js';
export type { RiichiRuleset } from './riichi-ruleset.js';
export type { MeldRulesPolicy, OpenMeldClaimContext } from './meld-rules-policy.js';
export { seededRandom } from './seeded-random.js';
export {
  canWinWith,
  isCompleteHand,
  tileMatchesNormalized,
  waitingTiles,
} from './hand-analysis.js';
export { buildMatchSnapshot } from './snapshot.js';
export { toKyoku } from './to-kyoku.js';
export type { HandEndSummary, HandEndWinScoring, HandEndYakuLine } from './hand-end-summary.js';
export { toHandEnd } from './hand-end-summary.js';
export {
  createInitialKyoku,
  applyPlayerAction,
  getLegalActions,
  bindPlayerIds,
  type MatchContext,
} from './engine/riichi-engine.js';
export { advanceDrawPhase } from './engine/advance-turn.js';
export {
  inferExhaustiveDrawDeclarationKind,
  playerTenpaiAtExhaustiveDraw,
} from './engine/exhaustive-draw.js';
export { WaitType } from './scoring/wait-type.js';
export { SetKind } from './scoring/set-kind.js';
export { defaultChiitoitsuMode, isChiitoitsu } from './scoring/chiitoitsu.js';
export { runStandardScoreWin } from './scoring/standard-score-win.js';
export { standardFormatScoreText } from './scoring/payment-text.js';
export type { ScoreLimit, WinScoringPolicy } from './scoring/win-scoring-policy.js';
export { agariDeltas, ryuukyokuDeltas } from './scoring/score.js';
export { isTenpai, waits } from './scoring/decompose.js';
export {
  ScoringTile,
  DRAGON_SCORING_TILES,
  GREEN_SCORING_TILE_SET,
  WIND_SCORING_TILES,
  type ScoringTileCounts,
  emptyScoringTileCounts,
  getScoringTileCount,
  incrementScoringTileCount,
  isHonorScoringTile,
  isSuitedScoringTile,
  isTerminalOrHonorScoringTile,
  isTerminalScoringTile,
  scoringTileCounts,
  scoringTileFor,
  scoringTileToWind,
  windToScoringTile,
} from './scoring/scoring-tile.js';
export { evaluateWin, isLegalWin } from './scoring/legal-win.js';
export type { FullSet, Rules, ScoreResult, WinContext, YakuLine } from './scoring/types.js';
export type { YakuScoringPolicy } from './scoring/yaku-scoring-policy.js';
export type {
  ConditionalYakuDetector,
  YakuDetector,
  YakuDetectorId,
} from './scoring/yaku/yaku-detector.js';
export type {
  ConditionalYakuContext,
  WinMatchContext,
  WinMatchRon,
  WinMatchTsumo,
} from './scoring/yaku/conditional-yaku-context.js';
export { buildWinMatchContext } from './scoring/yaku/conditional-yaku-context.js';
export type { YakuCheckContext } from './scoring/yaku/context.js';
export type { ParsedHand } from './scoring/yaku/parsed-hand.js';
export { detectYaku, detectYakuFromContext } from './scoring/yaku/collect-detected-yaku.js';
export {
  isChankanWin,
  isDoubleRiichi,
  isHaitei,
  isHoutei,
  isRinshanWin,
  loserPlayer,
  loserProvesAllDiscardsWouldDealIn,
  winnerPlayer,
} from './scoring/win-situation.js';
export { gameActionFromWire, gameActionToWire } from './wire-game-action.js';
export type { TileGameAction } from './wire-game-action.js';
