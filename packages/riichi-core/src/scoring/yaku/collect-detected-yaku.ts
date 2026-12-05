import type { YakuScoringPolicy } from '../yaku-scoring-policy.js';
import { collectConditionalYakuLines, collectYakuLines } from '../yaku-scoring-policy.js';
import type { YakuLine } from '../types.js';
import type { WinContext } from '../types.js';
import { buildYakuCheckContext } from './context.js';
import type { ParsedHand } from './parsed-hand.js';

export function detectYaku(
  parsed: ParsedHand,
  winContext: WinContext,
  menzen: boolean,
  scoring: YakuScoringPolicy,
): { lines: YakuLine[]; yakuman: number } {
  const yakuCheckContext = buildYakuCheckContext(parsed, winContext, menzen);
  const match = winContext.match ?? null;
  const yakumanLines: YakuLine[] = [];
  let yakuman = 0;

  for (const checker of scoring.yakumanCheckers) {
    if (checker.matchCount(yakuCheckContext) === 0) continue;
    yakuman++;
    yakumanLines.push({
      yaku: checker.yaku,
      han: scoring.hanFor(checker.yaku, yakuCheckContext),
    });
  }

  for (const checker of scoring.conditionalYakumanCheckers ?? []) {
    if (checker.matchCount({ match, winContext, yakuCheckContext }) === 0) {
      continue;
    }
    yakuman++;
    yakumanLines.push({
      yaku: checker.yaku,
      han: scoring.hanFor(checker.yaku, yakuCheckContext),
    });
  }

  if (yakuman > 0) return { lines: yakumanLines, yakuman };

  const shapeLines = collectYakuLines(scoring, yakuCheckContext, scoring.standardCheckers);
  const situationalLines = collectConditionalYakuLines(
    scoring,
    yakuCheckContext,
    match,
    scoring.conditionalCheckers,
  );

  return {
    lines: [...situationalLines, ...shapeLines],
    yakuman: 0,
  };
}
