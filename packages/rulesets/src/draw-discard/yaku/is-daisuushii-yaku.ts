import { Wind } from '@paifu/game-protocol';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { doesStandardInterpretationHaveTripletOfTileId } from '../agari/does-standard-interpretation-have-triplet-of-tile-id.js';
import { getHonorTileIdForWind } from '../agari/get-honor-tile-id-for-wind.js';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { AgariYakuContext } from './agari-yaku-context.js';

const WINDS_FOR_DAISUUSHII: readonly Wind[] = [Wind.East, Wind.South, Wind.West, Wind.North];

export function isDaisuushiiYaku(
  interpretation: AgariInterpretation,
  ruleset: MatchRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  return WINDS_FOR_DAISUUSHII.every((wind) =>
    doesStandardInterpretationHaveTripletOfTileId(
      interpretation,
      getHonorTileIdForWind(wind),
      ruleset,
    ),
  );
}
