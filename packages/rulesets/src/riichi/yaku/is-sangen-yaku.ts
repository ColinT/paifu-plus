import { TileId } from '@paifu/tiles';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { doesStandardInterpretationHaveTripletOfTileId } from '../agari/does-standard-interpretation-have-triplet-of-tile-id.js';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { AgariYakuContext } from './agari-yaku-context.js';

const DRAGON_CANONICAL_TRIPLET_TILE_IDS: readonly TileId[] = [
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorChun,
];

export function isSangenYaku(
  interpretation: AgariInterpretation,
  ruleset: MatchRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  return DRAGON_CANONICAL_TRIPLET_TILE_IDS.some((tileId) =>
    doesStandardInterpretationHaveTripletOfTileId(interpretation, tileId, ruleset),
  );
}
