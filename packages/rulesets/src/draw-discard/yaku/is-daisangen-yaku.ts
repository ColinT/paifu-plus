import { TileId } from '@paifu/tiles';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { doesStandardInterpretationHaveTripletOfTileId } from '../agari/does-standard-interpretation-have-triplet-of-tile-id.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const DAISANGEN_DRAGON_TRIPLET_TILE_IDS: readonly TileId[] = [
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorChun,
];

export function isDaisangenYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  return DAISANGEN_DRAGON_TRIPLET_TILE_IDS.every((tileId) =>
    doesStandardInterpretationHaveTripletOfTileId(interpretation, tileId, ruleset),
  );
}
