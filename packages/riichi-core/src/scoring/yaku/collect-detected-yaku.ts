import type { YakuScoringPolicy } from '../yaku-scoring-policy.js';
import { collectYakuLines } from '../yaku-scoring-policy.js';
import type { YakuLine } from '../types.js';
import type { WinContext } from '../types.js';
import { buildYakuCheckContext } from './context.js';
import type { ParsedHand } from './parsed-hand.js';

export function detectYaku(
  parsed: ParsedHand,
  win: WinContext,
  menzen: boolean,
  scoring: YakuScoringPolicy,
): { lines: YakuLine[]; yakuman: number } {
  const context = buildYakuCheckContext(parsed, win, menzen);
  const yakumanLines: YakuLine[] = [];
  let yakuman = 0;

  for (const checker of scoring.yakumanCheckers) {
    if (checker.matchCount(context) === 0) continue;
    yakuman++;
    yakumanLines.push({
      yaku: checker.yaku,
      han: scoring.hanFor(checker.yaku, context),
    });
  }
  if (yakuman > 0) return { lines: yakumanLines, yakuman };

  return {
    lines: collectYakuLines(scoring, context, scoring.standardCheckers),
    yakuman: 0,
  };
}
