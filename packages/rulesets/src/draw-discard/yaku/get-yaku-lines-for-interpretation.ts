import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { applyYakuExclusions } from './apply-yaku-exclusions.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { checkAllSimplesYaku } from './check-all-simples-yaku.js';
import { checkChantaYaku } from './check-chanta-yaku.js';
import { checkClosedTsumoYaku } from './check-closed-tsumo-yaku.js';
import { checkIipeikouYaku } from './check-iipeikou-yaku.js';
import { checkJunchanYaku } from './check-junchan-yaku.js';
import { checkRyanpeikouYaku } from './check-ryanpeikou-yaku.js';
import { checkSevenPairsYaku } from './check-seven-pairs-yaku.js';
import { checkThirteenOrphansYaku } from './check-thirteen-orphans-yaku.js';

function collectPrimaryYakuLines(
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
): HandEndYakuLine[] {
  const lines: HandEndYakuLine[] = [];
  switch (interpretation.kind) {
    case AgariInterpretationKind.ThirteenOrphans: {
      const line = checkThirteenOrphansYaku(context, interpretation);
      if (line !== null) {
        lines.push(line);
      }
      break;
    }
    case AgariInterpretationKind.SevenPairs: {
      const line = checkSevenPairsYaku(context, interpretation);
      if (line !== null) {
        lines.push(line);
      }
      break;
    }
    case AgariInterpretationKind.Standard: {
      for (const checker of [
        checkRyanpeikouYaku,
        checkIipeikouYaku,
        checkJunchanYaku,
        checkChantaYaku,
      ] as const) {
        const line = checker(context, interpretation);
        if (line !== null) {
          lines.push(line);
        }
      }
      break;
    }
  }
  const closedTsumo = checkClosedTsumoYaku(context, interpretation);
  if (closedTsumo !== null) {
    lines.push(closedTsumo);
  }
  return lines;
}

export function getYakuLinesForInterpretation(
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
): readonly HandEndYakuLine[] {
  const lines = collectPrimaryYakuLines(context, interpretation);
  if (lines.length === 0) {
    const tanyao = checkAllSimplesYaku(context, interpretation);
    if (tanyao !== null) {
      lines.push(tanyao);
    }
  }
  return applyYakuExclusions(lines, interpretation.kind);
}
