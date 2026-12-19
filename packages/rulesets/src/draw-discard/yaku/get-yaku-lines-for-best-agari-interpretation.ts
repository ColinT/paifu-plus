import type { HandEndYakuLine } from '@paifu/game-protocol';
import type { KyokuState, OriginalSeat } from '@paifu/riichi-core';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { getAgariInterpretations } from '../agari/get-agari-interpretations.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import { getBestWinningAgariOutcome } from '../scoring/get-best-winning-agari-outcome.js';
import { getTotalHanFromYakuLines } from '../scoring/get-total-han-from-yaku-lines.js';
import type { AgariWinParams } from '../agari/agari-win-params.js';
import { getAgariWinParamsForContext, type AgariYakuContext } from './agari-yaku-context.js';
import { getYakuLinesForInterpretation } from './get-yaku-lines-for-interpretation.js';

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
 * Yaku for the interpretation with the highest yaku-line han total (no fu/dora/payment table).
 * Use {@link getYakuLinesForBestScoredAgariInterpretation} when kyoku state is available.
 */
export function getYakuLinesForHighestHanAgariInterpretation(
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
  interpretations: readonly AgariInterpretation[],
): readonly HandEndYakuLine[] {
  let bestLines: HandEndYakuLine[] = [];
  let bestHan = -1;
  for (const interpretation of interpretations) {
    const lines = getYakuLinesForInterpretation(ruleset, context, interpretation);
    const han = getTotalHanFromYakuLines(lines);
    if (han > bestHan) {
      bestHan = han;
      bestLines = [...lines];
    }
  }
  return bestLines;
}

export function getAgariInterpretationsForContext(
  context: AgariYakuContext,
): readonly AgariInterpretation[] {
  return getAgariInterpretations(
    context.player,
    getAgariWinParamsForContext(context),
    context.chiitoitsuMode,
  );
}
