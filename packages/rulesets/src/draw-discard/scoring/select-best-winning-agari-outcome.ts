import type { HandEndYakuLine } from '@paifu/game-protocol';
import type { HandEndWinScoring } from '@paifu/riichi-core';
import { Yaku } from '@paifu/game-protocol';
import type { KyokuState, OriginalSeat } from '@paifu/riichi-core';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { getAgariInterpretations } from '../agari/get-agari-interpretations.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import {
  createAgariYakuContextFromKyoku,
  getAgariHandTileIds,
  type AgariWinParams,
} from '../yaku/agari-yaku-context.js';
import { getYakuLinesForInterpretation } from '../yaku/get-yaku-lines-for-interpretation.js';
import { appendDoraYakuLines, countDoraHan } from './count-dora-han.js';
import { calculateFuForSevenPairs } from './calculate-fu-for-seven-pairs.js';
import { calculateFuForStandardInterpretation } from './calculate-fu-for-standard-interpretation.js';
import { calculateFuForThirteenOrphans } from './calculate-fu-for-thirteen-orphans.js';
import { getAgariScoreDeltas } from './get-agari-score-deltas.js';
import { getLimitBase } from './get-limit-base.js';
import { getScoreText } from './get-score-text.js';
import { sumHanFromYakuLines } from './sum-han-from-yaku-lines.js';

export type WinningAgariOutcome = HandEndWinScoring & {
  readonly scoreDeltas: readonly [number, number, number, number];
};

function calculateFuForInterpretation(
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  interpretation: AgariInterpretation,
  isTsumo: boolean,
): number {
  switch (interpretation.kind) {
    case AgariInterpretationKind.ThirteenOrphans:
      return calculateFuForThirteenOrphans();
    case AgariInterpretationKind.SevenPairs:
      return calculateFuForSevenPairs();
    case AgariInterpretationKind.Standard:
      return calculateFuForStandardInterpretation(
        kyoku,
        winnerOriginalSeat,
        interpretation,
        isTsumo,
      );
  }
}

function countYakumanFromYakuLines(yakuLines: readonly HandEndYakuLine[]): number {
  if (yakuLines.some((line) => line.yaku === Yaku.ThirteenOrphans)) {
    return 1;
  }
  return 0;
}

function scoreOutcomeForInterpretation(
  ruleset: DrawDiscardRuleset,
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  winParams: AgariWinParams,
  interpretation: AgariInterpretation,
  loser: OriginalSeat | null,
): { readonly outcome: WinningAgariOutcome; readonly winnerGain: number } {
  const context = createAgariYakuContextFromKyoku(kyoku, winnerOriginalSeat, winParams);
  const handTileIds = getAgariHandTileIds(context);
  const baseYaku = getYakuLinesForInterpretation(
    ruleset.agariYakuDefinitions,
    context,
    interpretation,
  );
  const doraHan = countDoraHan(handTileIds, kyoku.doraIndicatorTileIds);
  const yaku = appendDoraYakuLines(baseYaku, doraHan);
  const han = sumHanFromYakuLines(yaku);
  const fu = calculateFuForInterpretation(
    kyoku,
    winnerOriginalSeat,
    interpretation,
    winParams.isTsumo,
  );
  const yakumanCount = countYakumanFromYakuLines(yaku);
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

export function selectBestWinningAgariOutcome(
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
    throw new Error('selectBestWinningAgariOutcome requires a winning hand');
  }

  let bestOutcome: WinningAgariOutcome | null = null;
  let bestWinnerGain = -1;
  for (const interpretation of interpretations) {
    const scored = scoreOutcomeForInterpretation(
      ruleset,
      kyoku,
      winnerOriginalSeat,
      winParams,
      interpretation,
      loser,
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
