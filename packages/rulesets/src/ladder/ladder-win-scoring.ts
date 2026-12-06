import {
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

function yakumanLimitName(yakumanCount: number): string {
  if (yakumanCount === 1) return 'Yakuman';
  if (yakumanCount === 2) return 'Double Yakuman';
  if (yakumanCount === 3) return 'Triple Yakuman';
  return `${yakumanCount}x Yakuman`;
}

/** Ladder limit table: double+ yakuman, counted yakuman, mangan steps, kiriage mangan. */
export function ladderLimitBase(han: number, fu: number, yakumanCount: number): ScoreLimit {
  if (yakumanCount > 0) {
    return { base: 8000 * yakumanCount, name: yakumanLimitName(yakumanCount) };
  }
  if (han >= 13) return { base: 8000, name: 'Counted Yakuman' };
  if (han >= 11) return { base: 6000, name: 'Triple Mangan' };
  if (han >= 8) return { base: 4000, name: 'Double Mangan' };
  if (han >= 6) return { base: 3000, name: 'Half Mangan' };
  if (han >= 5) return { base: 2000, name: 'Mangan' };
  const base = fu * Math.pow(2, 2 + han);
  if (
    ladderScoringOptions.kiriageMangan &&
    ((han === 4 && fu === 30) || (han === 3 && fu === 60))
  ) {
    return { base: 2000, name: 'Mangan' };
  }
  if (base >= 2000) return { base: 2000, name: 'Mangan' };
  return { base, name: null };
}

export const ladderWinScoring: WinScoringPolicy = {
  limitBase: ladderLimitBase,
  formatScoreText: standardFormatScoreText,
  scoreWin(request: AgariScoreRequest): AgariComposition {
    return runStandardScoreWin(
      request,
      { scoringShape: standardRiichiScoringShape, yakuScoring: ladderYakuScoring },
      this,
    );
  },
};
