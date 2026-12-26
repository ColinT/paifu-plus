import type { HandEndPayment } from '@paifu/game-protocol';
import { isPlayerInRiichi, originalSeatOrdinal, type HandEndWinScoring } from '@paifu/riichi-core';
import type { KyokuState, OriginalSeat } from '@paifu/riichi-core';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import {
  createAgariYakuContextFromKyoku,
  type AgariYakuContext,
  type AgariYakuWinCompletion,
} from '../agari/agari-yaku-context.js';
import { getAgariInterpretations } from '../agari/get-agari-interpretations.js';
import type { MatchRuleset } from '@paifu/riichi-core';
import { getYakuLinesForInterpretation } from '../yaku/get-yaku-lines-for-interpretation.js';
import { getDoraHan, getYakuLinesWithDoraHan } from './get-dora-han.js';
import { getFuForStandardInterpretation } from './get-fu-for-standard-interpretation.js';
import {
  getAgariHandEndPayments,
  getScoreDeltasFromHandEndPayments,
} from './get-agari-hand-end-payments.js';
import { getLimitBase } from './get-limit-base.js';
import { getScoreText } from './get-score-text.js';
import { getYakumanCountFromYakuLines } from './get-yakuman-count-from-yaku-lines.js';
import { getTotalHanFromYakuLines } from './get-total-han-from-yaku-lines.js';

export type WinningAgariOutcome = HandEndWinScoring & {
  readonly scoreDeltas: readonly [number, number, number, number];
  readonly payments: readonly HandEndPayment[];
};

/**
 * Kokushi is yakuman-class here; fu does not affect limit or payments.
 * Aotenjou (or other rulesets without yakuman caps) may need real kokushi fu later — out of scope for draw/discard demo.
 */
const NOMINAL_FU_WHEN_YAKUMAN = 30;

/** Chiitoitsu is always 25 fu under standard Japanese rules. */
const FU_FOR_CHIITOITSU = 25;

function getFuForInterpretation(
  ruleset: MatchRuleset,
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  interpretation: AgariInterpretation,
  context: AgariYakuContext,
): number {
  switch (interpretation.kind) {
    case AgariInterpretationKind.ThirteenOrphans:
      return NOMINAL_FU_WHEN_YAKUMAN;
    case AgariInterpretationKind.SevenPairs:
      return FU_FOR_CHIITOITSU;
    case AgariInterpretationKind.Standard:
      return getFuForStandardInterpretation(
        ruleset,
        kyoku,
        winnerOriginalSeat,
        interpretation,
        context,
      );
  }
}

function scoreOutcomeForInterpretation(
  ruleset: MatchRuleset,
  kyoku: KyokuState,
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
  loser: OriginalSeat | null,
): { readonly outcome: WinningAgariOutcome; readonly winnerGain: number } {
  const baseYaku = getYakuLinesForInterpretation(ruleset, context, interpretation);
  let doraHan = getDoraHan(interpretation.agariHandTileIds, kyoku.doraIndicatorTileIds, ruleset);
  if (isPlayerInRiichi(context.player.riichiDeclaration)) {
    doraHan += getDoraHan(interpretation.agariHandTileIds, kyoku.uraIndicatorTileIds, ruleset);
  }
  doraHan += ruleset.getAkaDoraHan(interpretation.agariHandTileIds);
  const yaku = getYakuLinesWithDoraHan(baseYaku, doraHan);
  const han = getTotalHanFromYakuLines(yaku);
  const yakumanCount = getYakumanCountFromYakuLines(yaku);
  let fu = getFuForInterpretation(
    ruleset,
    kyoku,
    context.winnerOriginalSeat,
    interpretation,
    context,
  );
  if (yakumanCount > 0) {
    fu = NOMINAL_FU_WHEN_YAKUMAN;
  }
  const { base, limitName } = getLimitBase(han, fu, yakumanCount);
  const isDealer = context.winnerOriginalSeat === kyoku.dealerOriginalSeat;
  const scoreText = getScoreText(base, fu, han, limitName, isDealer, context.isTsumo);
  const payments = getAgariHandEndPayments({
    winner: context.winnerOriginalSeat,
    loser,
    dealerOriginalSeat: kyoku.dealerOriginalSeat,
    isTsumo: context.isTsumo,
    base,
    honba: kyoku.honba,
    riichiSticks: kyoku.riichiSticks,
  });
  const scoreDeltas = getScoreDeltasFromHandEndPayments(payments);
  const winnerGain = scoreDeltas[originalSeatOrdinal(context.winnerOriginalSeat)];
  const outcome: WinningAgariOutcome = { han, fu, scoreText, yaku, scoreDeltas, payments };
  return { outcome, winnerGain };
}

export function getBestWinningAgariOutcome(
  ruleset: MatchRuleset,
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  winCompletion: AgariYakuWinCompletion,
  loser: OriginalSeat | null,
): WinningAgariOutcome {
  const context = createAgariYakuContextFromKyoku(kyoku, winnerOriginalSeat, winCompletion);
  const interpretations = getAgariInterpretations(ruleset, context);
  if (interpretations.length === 0) {
    throw new Error('getBestWinningAgariOutcome requires a winning hand');
  }

  let bestOutcome: WinningAgariOutcome | null = null;
  for (const interpretation of interpretations) {
    const scored = scoreOutcomeForInterpretation(ruleset, kyoku, context, interpretation, loser);
    if (bestOutcome === null) {
      bestOutcome = scored.outcome;
      continue;
    }
    const candidate = scored.outcome;
    const candidateYakuman = getYakumanCountFromYakuLines(candidate.yaku);
    const bestYakuman = getYakumanCountFromYakuLines(bestOutcome.yaku);
    if (candidateYakuman !== bestYakuman) {
      if (candidateYakuman > bestYakuman) {
        bestOutcome = candidate;
      }
      continue;
    }
    if (candidate.han !== bestOutcome.han) {
      if (candidate.han > bestOutcome.han) {
        bestOutcome = candidate;
      }
      continue;
    }
    if (candidate.fu < bestOutcome.fu) {
      bestOutcome = candidate;
    }
  }
  if (bestOutcome === null) {
    throw new Error('no agari outcome');
  }
  return bestOutcome;
}
