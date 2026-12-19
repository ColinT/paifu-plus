import type { TileId } from '@paifu/tiles';
import type { StandardAgariInterpretation } from './agari-interpretation.js';
import { getAgariCanonicalTileId } from './agari-canonical-tile-id.js';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';

export function doesStandardInterpretationHaveTripletOfTileId(
  interpretation: StandardAgariInterpretation,
  canonicalTripletTileId: TileId,
): boolean {
  for (const group of [...interpretation.openMeldGroups, ...interpretation.concealedMeldGroups]) {
    if (group.kind !== AgariMeldGroupKind.Triplet) {
      continue;
    }
    const tripletTileId = group.tileIds[0];
    if (tripletTileId === undefined) {
      continue;
    }
    if (getAgariCanonicalTileId(tripletTileId) === canonicalTripletTileId) {
      return true;
    }
  }
  return false;
}
