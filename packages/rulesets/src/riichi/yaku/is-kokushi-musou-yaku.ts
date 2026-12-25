import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isKokushiMusouYaku(
  interpretation: AgariInterpretation,
  ruleset: MatchRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  const canonicalPairTileId = ruleset.getAgariCanonicalTileId(interpretation.pairTileId);
  for (const kokushiMusouTileId of ruleset.kokushiMusouTileIds) {
    if (ruleset.getAgariCanonicalTileId(kokushiMusouTileId) === canonicalPairTileId) {
      return true;
    }
  }
  return false;
}
