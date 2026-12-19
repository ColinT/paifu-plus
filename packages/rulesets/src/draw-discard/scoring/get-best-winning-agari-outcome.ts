import type { HandEndYakuLine } from '@paifu/game-protocol';
import type { HandEndWinScoring } from '@paifu/riichi-core';
import { Yaku } from '@paifu/game-protocol';
import type { KyokuState, OriginalSeat } from '@paifu/riichi-core';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type {
  AgariInterpretation,
  StandardAgariInterpretation,
} from '../agari/agari-interpretation.js';
import { getAgariInterpretations } from '../agari/get-agari-interpretations.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import {
  createAgariYakuContextFromKyoku,
  getAgariHandTileIds,
  type AgariWinParams,
} from '../yaku/agari-yaku-context.js';
import { getYakuLinesForAgariHand } from '../yaku/get-yaku-lines-for-agari-hand.js';
import { getDoraHan, getYakuLinesWithDoraHan } from './get-dora-han.js';
import { getFuForStandardInterpretation } from './get-fu-for-standard-interpretation.js';
import { getAgariScoreDeltas } from './get-agari-score-deltas.js';
import { getLimitBase } from './get-limit-base.js';
import { getScoreText } from './get-score-text.js';
import { getTotalHanFromYakuLines } from './get-total-han-from-yaku-lines.js';

export type WinningAgariOutcome = HandEndWinScoring & {
  readonly scoreDeltas: readonly [number, number, number, number];
};

/**
 * Kokushi is yakuman-class here; fu does not affect limit or payments.
 * Aotenjou (or other rulesets without yakuman caps) may need real kokushi fu later — out of scope for draw/discard demo.
 */
const NOMINAL_FU_WHEN_YAKUMAN = 30;

/** Chiitoitsu is always 25 fu under standard Japanese rules. */
const FU_FOR_CHIITOITSU = 25;

function getYakumanCountFromYakuLines(yakuLines: readonly HandEndYakuLine[]): number {
  if (yakuLines.some((line) => line.yaku === Yaku.ThirteenOrphans)) {
    return 1;
  }
  return 0;
}

function isSevenPairsYakuInLines(yakuLines: readonly HandEndYakuLine[]): boolean {
  return yakuLines.some((line) => line.yaku === Yaku.SevenPairs);
}

function getStandardInterpretationsForFuScoring(
  interpretations: readonly AgariInterpretation[],
): readonly StandardAgariInterpretation[] {
  return interpretations.filter(
    (interpretation): interpretation is StandardAgariInterpretation =>
      interpretation.kind === AgariInterpretationKind.Standard,
  );
}

function getWinningAgariOutcomeForScoredHand(
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  winParams: AgariWinParams,
  loser: OriginalSeat | null,
  yaku: readonly HandEndYakuLine[],
  han: number,
  fu: number,
): { readonly outcome: WinningAgariOutcome; readonly winnerGain: number } {
  const yakumanCount = getYakumanCountFromYakuLines(yaku);
  const { base, limitName } = getLimitBase(han, fu, yakumanCount);
  const isDealer = winnerOriginalSeat === kyoku.dealerOriginalSeat;
  const scoreText = getScoreText(base, fu, han, limitName, isDealer, winParams.isTsumo);
  const { scoreDeltas, winnerGain } = getAgariScoreDeltas({
    winner: winnerOriginalSeat,
    loser,
    dealerOriginalSeat: kyoku.dealerOriginalSeat,
    isTsumo: winParams.isTsumo,
    base,
    honba: kyoku.honba,
    riichiSticks: kyoku.riichiSticks,
  });
  const outcome: WinningAgariOutcome = { han, fu, scoreText, yaku, scoreDeltas };
  return { outcome, winnerGain };
}

export function getBestWinningAgariOutcome(
  ruleset: DrawDiscardRuleset,
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  winParams: AgariWinParams,
  loser: OriginalSeat | null,
): WinningAgariOutcome {
  const player = kyoku.players[winnerOriginalSeat];
  const extraWinningTileId =
    winParams.isTsumo || player.concealedTileIds.includes(winParams.winningTileId)
      ? null
      : winParams.winningTileId;
  const interpretations = getAgariInterpretations(player, extraWinningTileId, kyoku.chiitoitsuMode);
  if (interpretations.length === 0) {
    throw new Error('getBestWinningAgariOutcome requires a winning hand');
  }

  const context = createAgariYakuContextFromKyoku(kyoku, winnerOriginalSeat, winParams);
  const handTileIds = getAgariHandTileIds(context);
  const baseYaku = getYakuLinesForAgariHand(ruleset, context);
  const doraHan = getDoraHan(handTileIds, kyoku.doraIndicatorTileIds);
  const yaku = getYakuLinesWithDoraHan(baseYaku, doraHan);
  const han = getTotalHanFromYakuLines(yaku);
  const yakumanCount = getYakumanCountFromYakuLines(yaku);

  if (yakumanCount > 0) {
    return getWinningAgariOutcomeForScoredHand(
      kyoku,
      winnerOriginalSeat,
      winParams,
      loser,
      yaku,
      han,
      NOMINAL_FU_WHEN_YAKUMAN,
    ).outcome;
  }

  if (isSevenPairsYakuInLines(yaku)) {
    return getWinningAgariOutcomeForScoredHand(
      kyoku,
      winnerOriginalSeat,
      winParams,
      loser,
      yaku,
      han,
      FU_FOR_CHIITOITSU,
    ).outcome;
  }

  const standardInterpretations = getStandardInterpretationsForFuScoring(interpretations);
  if (standardInterpretations.length === 0) {
    throw new Error('getBestWinningAgariOutcome requires a standard fu shape');
  }

  let bestOutcome: WinningAgariOutcome | null = null;
  let bestWinnerGain = -1;
  for (const interpretation of standardInterpretations) {
    const fu = getFuForStandardInterpretation(
      kyoku,
      winnerOriginalSeat,
      interpretation,
      winParams.isTsumo,
    );
    const scored = getWinningAgariOutcomeForScoredHand(
      kyoku,
      winnerOriginalSeat,
      winParams,
      loser,
      yaku,
      han,
      fu,
    );
    if (scored.winnerGain > bestWinnerGain) {
      bestWinnerGain = scored.winnerGain;
      bestOutcome = scored.outcome;
    }
  }
  if (bestOutcome === null) {
    throw new Error('no agari outcome');
  }
  return bestOutcome;
}
