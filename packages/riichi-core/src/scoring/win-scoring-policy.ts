import type { ScoreResult, WinContext } from './types.js';

/** Base points `a` and optional limit hand label. */
export interface ScoreLimit {
  readonly base: number;
  readonly name: string | null;
}

/**
 * Ruleset-owned win valuation: limits (kiriage, yakuman multiples), display text, and full {@link scoreWin}.
 * Engine calls `ruleset.winScoring.scoreWin` only — not a core default.
 */
export interface WinScoringPolicy {
  limitBase(han: number, fu: number, yakumanCount: number, ctx: WinContext): ScoreLimit;

  formatScoreText(
    base: number,
    fu: number,
    han: number,
    limitName: string | null,
    isDealer: boolean,
    isTsumo: boolean,
  ): string;

  scoreWin(ctx: WinContext): ScoreResult;
}
