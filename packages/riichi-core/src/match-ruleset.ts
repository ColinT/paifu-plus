import type {
  CpuCharacterId,
  ExhaustiveDrawDeclarationMode,
  OriginalSeatAssignmentMode,
  OriginalSeatRandomizationMethod,
  RiichiInPlayDiscardMode,
  GameActionCandidateTile,
  GameActionMeldTile,
  Meld,
  MeldKind,
} from '@paifu/game-protocol';
import type { CpuDecisionProfile } from './cpu-decision-profile.js';
import type { MatchWallPolicyKind } from './match-wall-policy-kind.js';
import type { MatchEnginePolicy } from './match-log/match-engine-policy.js';
import type { MatchOpenCallPolicy } from './match-open-call-policy.js';
import type { MatchTileset } from './match-tileset.js';
import type { PlayerOpenMeld } from './player-open-meld.js';
import type { OriginalSeat } from './seats/original-seat.js';
import type { OpenCallSeatRelation } from './seats/open-call-seat-relation.js';
import type { OpenCallMeldPreviewContext } from './open-call-meld-preview-context.js';
import type { MeldFormingTileGameAction } from './wire-game-action.js';
import type { TileId } from '@paifu/tiles';
import type { AgariYakuDefinition } from './agari-yaku-definition.js';
import type { ChiSequenceTriple } from './chi-sequence-triple.js';
import type { ChiitoitsuModeId } from './chiitoitsu-mode.js';
import type {
  EndKyokuMatchContinuation,
  EndKyokuMatchContinuationContext,
} from './end-kyoku-match-continuation.js';
import type { HandEndSummary } from './hand-end-summary.js';

/** Match preset for draw/discard and future full riichi (scoring hooks come in a follow-up PR). */
export interface MatchRuleset {
  readonly id: string;
  readonly displayName: string;
  readonly tileset: MatchTileset;
  readonly seatCount: number;
  /**
   * Baseline concealed tile count for a full hand (e.g. 14 in four-player riichi, including the
   * separated draw / tsumo slot). Used for deals and default UI layout — not a cap after kan or kita.
   */
  readonly normalHandSize: number;
  /** Six-sided dice rolled to determine the wall break point (standard yonma riichi: 2). */
  readonly diceCount: number;
  readonly startingScore: number;
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  /** After riichi, whether the sole legal tsumogiri discard is client-auto-sent or hand-tapped. */
  readonly riichiInPlayDiscardMode: RiichiInPlayDiscardMode;
  readonly originalSeatAssignmentMode: OriginalSeatAssignmentMode;
  readonly originalSeatRandomizationMethod: OriginalSeatRandomizationMethod;
  /** When set, discards open a claim window with these call kinds and priority. */
  readonly openCallPolicy: MatchOpenCallPolicy | null;
  readonly matchEngine: MatchEnginePolicy;
  readonly chiitoitsuMode: ChiitoitsuModeId;
  readonly chiSequences: readonly ChiSequenceTriple[];
  readonly kokushiMusouTileIds: readonly TileId[];
  readonly agariYakuDefinitions: readonly AgariYakuDefinition[];
  /** How long a CPU seat pauses before each of its actions, so the table reads as "thinking". */
  readonly cpuMoveDelayMilliseconds: number;
  /** Default CPU character for seats when no per-seat id is wired yet. */
  getDefaultCpuCharacterId(): CpuCharacterId;
  getCpuDecisionProfile(cpuCharacterId: CpuCharacterId): CpuDecisionProfile;
  /** Live wall vs dead-wall / dora layout (e.g. Chinese variants use {@link MatchWallPolicyKind.NoDeadWall}). */
  readonly wallPolicy: MatchWallPolicyKind;
  /**
   * Whether forming this kan meld flips an additional kan-dora indicator (timing differs by ruleset).
   */
  isKanDoraIndicatorRevealedForKan(kanMeldKind: MeldKind): boolean;
  /**
   * Complete (pre-win, concealed + melded) tile count for a hand holding `melds`. Chi/pon trade
   * three concealed tiles for an open group of the same three, so they never change this — but
   * other meld kinds grow a hand beyond {@link normalHandSize}, and which kinds do, and by how
   * much, is a ruleset decision: standard riichi kan holds four tiles instead of three, while
   * other rulesets may grow a hand for their own meld kinds (e.g. Chinese flowers, sanma kita).
   */
  getCompleteHandSizeForMelds(melds: readonly Meld[]): number;
  /** Maps variant catalog members (e.g. red five) to agari multiset bucket ids for this preset. */
  getAgariCanonicalTileId(tileId: TileId): TileId;
  /** Aka dora han contributed by special tiles in the winning hand; ruleset-specific policy. */
  getAkaDoraHan(handTileIds: readonly TileId[]): number;
  /**
   * The wire `tiles` shape for a meld-forming action (Pon, Chi, Ankan, Daiminkan, Kakan):
   * which of `candidateTiles` it uses, and whether each resulting tile will be shown to other
   * players once the meld is formed. Concealment is a ruleset decision — standard riichi ankan
   * shows 2 of 4 tiles, some Chinese rulesets show 0 of 4 — so this always goes through the
   * ruleset, never shared/generic code. `existingMelds` is this seat's current open melds —
   * needed for Kakan, whose full resulting shape (the embedded pon's 3 tiles plus the newly
   * added one) isn't derivable from `candidateTiles` (concealed tiles only) alone.
   */
  getGameActionMeldTiles(
    action: MeldFormingTileGameAction,
    candidateTiles: readonly GameActionCandidateTile[],
    existingMelds: readonly PlayerOpenMeld[],
    meldPreviewContext: OpenCallMeldPreviewContext,
  ): readonly GameActionMeldTile[];
  /**
   * Open meld wire shape for {@link match_snapshot} seats, redacted for `viewerOriginalSeat`
   * (null = spectator — same concealment as a seated non-owner). Own concealed hand tiles belong
   * on `snapshot.hand.concealed`, not on seat `player` fields.
   */
  getSnapshotMeldForViewer(
    meld: PlayerOpenMeld,
    meldOwnerOriginalSeat: OriginalSeat,
    viewerOriginalSeat: OriginalSeat | null,
  ): Meld;
  /**
   * Which slot of a rotated open meld (`OpenCallTilePlacementMode.SeatRelationRotated`) the
   * called-from-discard tile occupies for a given seat relation and meld size. Call placement
   * is a ruleset decision — standard riichi rotates kamicha/toimen/shimocha one way, some
   * Chinese rulesets rotate differently — so this always goes through the ruleset; see
   * `getStandardCalledTileSlotIndexForSeatRelation` for the standard riichi default most
   * rulesets delegate to.
   */
  getCalledTileSlotIndexForSeatRelation(
    relation: OpenCallSeatRelation,
    meldTileCount: number,
  ): number;
  /** Whether honba increments and dealership repeats for this ended kyoku. */
  isRenchanAfterHandEnd(handEnd: HandEndSummary, dealerOriginalSeat: OriginalSeat): boolean;
  getEndKyokuMatchContinuation(
    context: EndKyokuMatchContinuationContext,
  ): EndKyokuMatchContinuation;
}
