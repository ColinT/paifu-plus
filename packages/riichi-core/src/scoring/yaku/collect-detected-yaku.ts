import type { YakuScoringPolicy } from '../yaku-scoring-policy.js';
import { collectConditionalYakuLines, collectYakuLines } from '../yaku-scoring-policy.js';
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
  const hand = buildYakuCheckContext(parsed, win, menzen);
  const match = win.match ?? null;
  const yakumanLines: YakuLine[] = [];
  let yakuman = 0;

  for (const checker of scoring.yakumanCheckers) {
    if (checker.matchCount(hand) === 0) continue;
    yakuman++;
    yakumanLines.push({
      yaku: checker.yaku,
      han: scoring.hanFor(checker.yaku, hand),
    });
  }

  for (const checker of scoring.conditionalYakumanCheckers ?? []) {
    if (checker.matchCount({ match, win, hand }) === 0) continue;
    yakuman++;
    yakumanLines.push({
      yaku: checker.yaku,
      han: scoring.hanFor(checker.yaku, hand),
    });
  }

  if (yakuman > 0) return { lines: yakumanLines, yakuman };

  const shapeLines = collectYakuLines(scoring, hand, scoring.standardCheckers);
  const situationalLines = collectConditionalYakuLines(
    scoring,
    hand,
    match,
    scoring.conditionalCheckers,
  );

  return {
    lines: [...situationalLines, ...shapeLines],
    yakuman: 0,
  };
}
