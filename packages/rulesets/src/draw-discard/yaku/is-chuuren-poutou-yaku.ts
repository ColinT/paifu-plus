import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { isChuurenPoutouForAgariHandTileIds } from '../agari/is-chuuren-poutou-for-agari-hand-tile-ids.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isChuurenPoutouYaku(
  interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  if (interpretation.openMeldGroups.length > 0) {
    return false;
  }
  return isChuurenPoutouForAgariHandTileIds(interpretation.agariHandTileIds);
}
