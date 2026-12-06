import type { AgariScoreRequest } from './agari-score-request.js';
import type { AgariComposition } from './types.js';

/** Base points `a` and optional limit hand label. */
export interface ScoreLimit {
  readonly base: number;
  readonly name: string | null;
}

/**
 * Ruleset-owned win valuation and full score pipeline from {@link AgariScoreRequest}.
 */
export interface WinScoringPolicy {
  limitBase(han: number, fu: number, yakumanCount: number): ScoreLimit;

  formatScoreText(
    base: number,
    fu: number,
    han: number,
    limitName: string | null,
    isDealer: boolean,
    isTsumo: boolean,
  ): string;

  scoreWin(request: AgariScoreRequest): AgariComposition;
}
