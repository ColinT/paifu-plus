import { formatScoreLimitKind } from './format-score-limit.js';
import type { ScoreLimitKind } from './score-limit-kind.js';

const roundUp = (value: number) => Math.ceil(value / 100) * 100;

function scorePrefix(
  fu: number,
  han: number,
  limitKind: ScoreLimitKind | null,
  yakumanCount: number,
): string {
  if (limitKind) return formatScoreLimitKind(limitKind, yakumanCount);
  return `${fu} fu ${han} han`;
}

/** Default English payment summary (rulesets may override via {@link WinScoringPolicy.formatScoreText}). */
export function standardFormatScoreText(
  base: number,
  fu: number,
  han: number,
  limitKind: ScoreLimitKind | null,
  yakumanCount: number,
  isDealer: boolean,
  isTsumo: boolean,
): string {
  const prefix = scorePrefix(fu, han, limitKind, yakumanCount);
  if (isTsumo) {
    if (isDealer) return `${prefix} ${roundUp(base * 2)} points from all`;
    return `${prefix} ${roundUp(base)}-${roundUp(base * 2)} points`;
  }
  return `${prefix} ${roundUp(base * (isDealer ? 6 : 4))} points`;
}
