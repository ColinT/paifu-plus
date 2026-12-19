import type { HandEndYakuLine } from '@paifu/game-protocol';
import type { KyokuState, OriginalSeat } from '@paifu/riichi-core';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import { getBestWinningAgariOutcome } from '../scoring/get-best-winning-agari-outcome.js';
import type { AgariYakuContext, AgariWinParams } from './agari-yaku-context.js';
import { getYakuLinesForAgariHand } from './get-yaku-lines-for-agari-hand.js';

/** Full table score (han, fu, dora, payments) — same interpretation as {@link applyTsumoWin} / ron hand-end. */
export function getYakuLinesForBestScoredAgariInterpretation(
  ruleset: DrawDiscardRuleset,
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  winParams: AgariWinParams,
  loser: OriginalSeat | null,
): readonly HandEndYakuLine[] {
  return getBestWinningAgariOutcome(ruleset, kyoku, winnerOriginalSeat, winParams, loser).yaku;
}

/**
 * Yaku from hand tiles (no fu/dora/payment table).
 * Use {@link getYakuLinesForBestScoredAgariInterpretation} when kyoku state is available.
 */
export function getYakuLinesForHighestHanAgariInterpretation(
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): readonly HandEndYakuLine[] {
  return getYakuLinesForAgariHand(ruleset, context);
}
