import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { isPlayerMenzen } from '@paifu/riichi-core';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { AgariYakuContext } from './agari-yaku-context.js';

/** 門前清自摸和 */
export function isMenzenTsumoYaku(
  interpretation: AgariInterpretation,
  _ruleset: MatchRuleset,
  context: AgariYakuContext,
): boolean {
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  if (!context.isTsumo) {
    return false;
  }
  return isPlayerMenzen(context.player);
}
