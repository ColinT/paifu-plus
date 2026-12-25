import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { isTerminalAgariTile } from '../agari/agari-tile-sets.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isChinroutouYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  const handTileIds = interpretation.agariHandTileIds;
  if (handTileIds.length === 0) {
    return false;
  }
  return handTileIds.every((tileId) => isTerminalAgariTile(tileId, ruleset));
}
