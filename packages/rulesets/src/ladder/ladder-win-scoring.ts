import {
  ScoreLimitKind,
  standardFormatScoreText,
  type AgariScoreRequest,
  type ScoreLimit,
  type AgariComposition,
  type WinScoringPolicy,
} from '@paifu/riichi-core';
import { standardRiichiScoringShape } from '../riichi/standard-riichi-scoring-shape.js';
import { runStandardScoreWin } from '../scoring/run-standard-score-win.js';
import { ladderScoringOptions } from './ladder-scoring-options.js';
import { ladderYakuScoring } from './ladder-yaku-scoring.js';
import { ladderFuScoring } from './ladder-fu-scoring.js';

function yakumanLimitKind(yakumanCount: number): ScoreLimitKind {
  if (yakumanCount === 2) return ScoreLimitKind.DoubleYakuman;
  if (yakumanCount === 3) return ScoreLimitKind.TripleYakuman;
  return ScoreLimitKind.Yakuman;
}

/** Ladder limit table: double+ yakuman, counted yakuman, mangan steps, kiriage mangan. */
export function ladderLimitBase(han: number, fu: number, yakumanCount: number): ScoreLimit {
  if (yakumanCount > 0) {
    return { base: 8000 * yakumanCount, kind: yakumanLimitKind(yakumanCount) };
  }
  if (han >= 13) return { base: 8000, kind: ScoreLimitKind.CountedYakuman };
  if (han >= 11) return { base: 6000, kind: ScoreLimitKind.TripleMangan };
  if (han >= 8) return { base: 4000, kind: ScoreLimitKind.DoubleMangan };
  if (han >= 6) return { base: 3000, kind: ScoreLimitKind.HalfMangan };
  if (han >= 5) return { base: 2000, kind: ScoreLimitKind.Mangan };
  const base = fu * Math.pow(2, 2 + han);
  if (
    ladderScoringOptions.kiriageMangan &&
    ((han === 4 && fu === 30) || (han === 3 && fu === 60))
  ) {
    return { base: 2000, kind: ScoreLimitKind.Mangan };
  }
  if (base >= 2000) return { base: 2000, kind: ScoreLimitKind.Mangan };
  return { base, kind: null };
}

export const ladderWinScoring: WinScoringPolicy = {
  limitBase: ladderLimitBase,
  formatScoreText: standardFormatScoreText,
  scoreWin(request: AgariScoreRequest): AgariComposition {
    return runStandardScoreWin(
      request,
      {
        scoringShape: standardRiichiScoringShape,
        yakuScoring: ladderYakuScoring,
        fuScoring: ladderFuScoring,
      },
      this,
    );
  },
};
