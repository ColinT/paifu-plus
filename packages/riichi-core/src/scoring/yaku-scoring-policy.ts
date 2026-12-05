import type { Yaku } from '@paifu/game-protocol';
import type { YakuLine } from './types.js';
import type { YakuChecker } from './yaku/yaku-checker.js';
import type { YakuCheckContext } from './yaku/context.js';

export interface YakuScoringPolicy {
  readonly standardCheckers: readonly YakuChecker[];
  readonly yakumanCheckers: readonly YakuChecker[];
  hanFor(yaku: Yaku, context: YakuCheckContext): number;
  countsAsYakuman(yaku: Yaku): boolean;
}

export function collectYakuLines(
  scoring: YakuScoringPolicy,
  context: YakuCheckContext,
  checkers: readonly YakuChecker[],
): YakuLine[] {
  const lines: YakuLine[] = [];
  for (const checker of checkers) {
    const count = checker.matchCount(context);
    if (count === 0) continue;
    const han = scoring.hanFor(checker.yaku, context);
    for (let copy = 0; copy < count; copy++) {
      lines.push({ yaku: checker.yaku, han });
    }
  }
  return lines;
}
