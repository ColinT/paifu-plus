import { TileId } from '@paifu/tiles';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { doesStandardInterpretationHaveTripletOfTileId } from '../agari/does-standard-interpretation-have-triplet-of-tile-id.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const SHOUSANGEN_DRAGON_TRIPLET_TILE_IDS: readonly TileId[] = [
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorChun,
];

export function isShousangenYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  let dragonTriplets = 0;
  for (const tileId of SHOUSANGEN_DRAGON_TRIPLET_TILE_IDS) {
    if (doesStandardInterpretationHaveTripletOfTileId(interpretation, tileId, ruleset)) {
      dragonTriplets += 1;
    }
  }
  if (dragonTriplets !== 2) {
    return false;
  }
  const pairTileId = ruleset.getAgariCanonicalTileId(interpretation.pairTileId);
  return SHOUSANGEN_DRAGON_TRIPLET_TILE_IDS.some(
    (dragonTileId) => ruleset.getAgariCanonicalTileId(dragonTileId) === pairTileId,
  );
}
