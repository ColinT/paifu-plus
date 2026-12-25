import { Wind } from '@paifu/game-protocol';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { isHonorAgariTile } from '../agari/agari-tile-sets.js';
import { doesStandardInterpretationHaveTripletOfTileId } from '../agari/does-standard-interpretation-have-triplet-of-tile-id.js';
import { getHonorTileIdForWind } from '../agari/get-honor-tile-id-for-wind.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const WINDS_FOR_SHOUSUUSHII: readonly Wind[] = [Wind.East, Wind.South, Wind.West, Wind.North];

export function isShousuushiiYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  let windTriplets = 0;
  for (const wind of WINDS_FOR_SHOUSUUSHII) {
    if (
      doesStandardInterpretationHaveTripletOfTileId(
        interpretation,
        getHonorTileIdForWind(wind),
        ruleset,
      )
    ) {
      windTriplets += 1;
    }
  }
  if (windTriplets !== 3) {
    return false;
  }
  const pairTileId = ruleset.getAgariCanonicalTileId(interpretation.pairTileId);
  if (!isHonorAgariTile(pairTileId, ruleset)) {
    return false;
  }
  return WINDS_FOR_SHOUSUUSHII.some(
    (wind) => ruleset.getAgariCanonicalTileId(getHonorTileIdForWind(wind)) === pairTileId,
  );
}
