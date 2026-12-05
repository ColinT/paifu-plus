import type { Yaku } from '@paifu/game-protocol';
import type { YakuLine } from './types.js';
import type { YakuChecker } from './yaku/yaku-checker.js';
import type { YakuCheckContext } from './yaku/context.js';
import type { ConditionalYakuChecker } from './yaku/conditional-yaku-checker.js';
import {
  buildConditionalYakuContext,
  type WinMatchContext,
} from './yaku/conditional-yaku-context.js';
import type { WinContext } from './types.js';

export interface YakuScoringPolicy {
  readonly standardCheckers: readonly YakuChecker[];
  readonly yakumanCheckers: readonly YakuChecker[];
  /** Situational yaku that need full kyoku state (riichi flow, wall, other seats). */
  readonly conditionalCheckers: readonly ConditionalYakuChecker[];
  /** Optional situational yakuman (e.g. open-riichi deal-in). */
  readonly conditionalYakumanCheckers?: readonly ConditionalYakuChecker[];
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

export function collectConditionalYakuLines(
  scoring: YakuScoringPolicy,
  yakuCheckContext: YakuCheckContext,
  match: WinMatchContext | null,
  checkers: readonly ConditionalYakuChecker[],
): YakuLine[] {
  const conditionalContext = buildConditionalYakuContext(yakuCheckContext, match);
  const lines: YakuLine[] = [];
  for (const checker of checkers) {
    const count = checker.matchCount(conditionalContext);
    if (count === 0) continue;
    const han = scoring.hanFor(checker.yaku, yakuCheckContext);
    for (let copy = 0; copy < count; copy++) {
      lines.push({ yaku: checker.yaku, han });
    }
  }
  return lines;
}

export function collectAllConditionalYakuLines(
  scoring: YakuScoringPolicy,
  yakuCheckContext: YakuCheckContext,
  winContext: WinContext,
): YakuLine[] {
  const match = winContext.match ?? null;
  return collectConditionalYakuLines(scoring, yakuCheckContext, match, scoring.conditionalCheckers);
}
