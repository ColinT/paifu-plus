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
import { getHanForAgariYaku } from './get-han-for-agari-yaku.js';

function appendYakuLineIf(
  lines: HandEndYakuLine[],
  yaku: Yaku,
  applies: boolean,
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
): void {
  if (!applies) {
    return;
  }
  lines.push({
    yaku,
    han: getHanForAgariYaku(yaku, context, interpretation),
  });
}

function collectPrimaryYakuLines(
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
): HandEndYakuLine[] {
  const lines: HandEndYakuLine[] = [];
  switch (interpretation.kind) {
    case AgariInterpretationKind.ThirteenOrphans:
      appendYakuLineIf(
        lines,
        Yaku.ThirteenOrphans,
        checkThirteenOrphansYaku(context, interpretation),
        context,
        interpretation,
      );
      break;
    case AgariInterpretationKind.SevenPairs:
      appendYakuLineIf(
        lines,
        Yaku.SevenPairs,
        checkSevenPairsYaku(context, interpretation),
        context,
        interpretation,
      );
      break;
    case AgariInterpretationKind.Standard:
      appendYakuLineIf(
        lines,
        Yaku.Ryanpeikou,
        checkRyanpeikouYaku(context, interpretation),
        context,
        interpretation,
      );
      appendYakuLineIf(
        lines,
        Yaku.Iipeikou,
        checkIipeikouYaku(context, interpretation),
        context,
        interpretation,
      );
      appendYakuLineIf(
        lines,
        Yaku.Junchan,
        checkJunchanYaku(context, interpretation),
        context,
        interpretation,
      );
      appendYakuLineIf(
        lines,
        Yaku.Chanta,
        checkChantaYaku(context, interpretation),
        context,
        interpretation,
      );
      break;
  }
  appendYakuLineIf(
    lines,
    Yaku.ClosedTsumo,
    checkClosedTsumoYaku(context, interpretation),
    context,
    interpretation,
  );
  return lines;
}

export function getYakuLinesForInterpretation(
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
): readonly HandEndYakuLine[] {
  const lines = collectPrimaryYakuLines(context, interpretation);
  if (lines.length === 0) {
    appendYakuLineIf(
      lines,
      Yaku.AllSimples,
      checkAllSimplesYaku(context, interpretation),
      context,
      interpretation,
    );
  }
  return applyYakuExclusions(lines, interpretation.kind);
}
