import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import type { AgariYakuDefinition } from './agari-yaku-definition.js';

function isOpenHandForAgariYakuHan(
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
): boolean {
  if (interpretation.kind === AgariInterpretationKind.Standard) {
    return interpretation.openMeldGroups.length > 0;
  }
  return context.player.melds.length > 0;
}

export function getHanForAgariYakuDefinition(
  definition: AgariYakuDefinition,
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
): number {
  return isOpenHandForAgariYakuHan(context, interpretation)
    ? definition.openHan
    : definition.closedHan;
}
