import type { Yaku } from '@paifu/game-protocol';
import type { ConditionalYakuContext } from './conditional-yaku-context.js';

/**
 * Yaku whose presence depends on match flow (riichi sticks, wall, discards, other seats), not only hand shape.
 * Ruleset {@link YakuScoringPolicy} lists these; checkers see full {@link ConditionalYakuContext}.
 */
export interface ConditionalYakuChecker {
  readonly yaku: Yaku;
  matchCount(conditionalContext: ConditionalYakuContext): number;
}
