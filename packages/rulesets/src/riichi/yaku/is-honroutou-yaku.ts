import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import { isTerminalOrHonorAgariTile } from '../agari/agari-tile-sets.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isHonroutouYaku(
  interpretation: AgariInterpretation,
  ruleset: MatchRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  const handTileIds = interpretation.agariHandTileIds;
  if (!handTileIds.every((tileId) => isTerminalOrHonorAgariTile(tileId, ruleset))) {
    return false;
  }
  const meldGroups = [...interpretation.openMeldGroups, ...interpretation.concealedMeldGroups];
  if (meldGroups.length !== 4) {
    return false;
  }
  return meldGroups.every((group) => group.kind === AgariMeldGroupKind.Triplet);
}
