import type { WinContext, YakuLine } from '../types.js';
import { buildYakuCheckContext } from './context.js';
import type { ParsedHand } from './parsed-hand.js';
import { standardYakuCheckers, yakumanCheckers } from './registry.js';
import type { YakuChecker } from './yaku-checker.js';

function collectMatches(
  checker: YakuChecker,
  context: ReturnType<typeof buildYakuCheckContext>,
): YakuLine[] {
  return [...checker.detect(context)];
}

/** Detect standard yaku (excluding dora, which is added separately). Returns [] if no yaku. */
export function detectYaku(
  parsed: ParsedHand,
  ctx: WinContext,
  menzen: boolean,
): { lines: YakuLine[]; yakuman: number } {
  const context = buildYakuCheckContext(parsed, ctx, menzen);
  const lines: YakuLine[] = [];
  let yakuman = 0;

  for (const checker of yakumanCheckers) {
    for (const line of collectMatches(checker, context)) {
      yakuman++;
      lines.push(line);
    }
  }
  if (yakuman > 0) return { lines, yakuman };

  for (const checker of standardYakuCheckers) {
    lines.push(...collectMatches(checker, context));
  }

  return { lines, yakuman: 0 };
}
