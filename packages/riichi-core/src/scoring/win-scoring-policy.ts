import type { AgariScoreRequest } from './agari-score-request.js';
import type { ScoreLimitKind } from './score-limit-kind.js';
import type { AgariComposition } from './types.js';

/** Base points `a` and optional limit band. */
export interface ScoreLimit {
  readonly base: number;
  readonly kind: ScoreLimitKind | null;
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
    limitKind: ScoreLimitKind | null,
    yakumanCount: number,
    isDealer: boolean,
    isTsumo: boolean,
  ): string;

  scoreWin(request: AgariScoreRequest): AgariComposition;
}
