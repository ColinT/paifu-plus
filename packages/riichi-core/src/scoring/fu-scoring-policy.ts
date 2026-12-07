import type { AgariHandView, FullSet } from './types.js';
import type { ScoringTile } from './scoring-tile.js';
import type { WaitType } from './wait-type.js';

/** Inputs for standard-hand fu (sets, wait placement, menzen). */
export interface FuCalcContext {
  readonly sets: readonly FullSet[];
  readonly pair: ScoringTile;
  readonly wait: WaitType;
  readonly hand: AgariHandView;
  readonly menzen: boolean;
}

/** Ruleset-owned fu table (standard riichi, variants, ladder presets). */
export interface FuScoringPolicy {
  fuForStandardHand(ctx: FuCalcContext): number;
  fuForChiitoitsu(ctx: Pick<FuCalcContext, 'hand' | 'menzen'>): number;
  /** Must align with pinfu yaku shape detectors for the same ruleset. */
  isPinfuFuShape(ctx: FuCalcContext): boolean;
}
