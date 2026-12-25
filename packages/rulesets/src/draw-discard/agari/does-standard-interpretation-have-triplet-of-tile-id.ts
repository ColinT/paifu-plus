import type { MatchRuleset } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import type { StandardAgariInterpretation } from './agari-interpretation.js';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';

export function doesStandardInterpretationHaveTripletOfTileId(
  interpretation: StandardAgariInterpretation,
  canonicalTripletTileId: TileId,
  ruleset: MatchRuleset,
): boolean {
  for (const group of [...interpretation.openMeldGroups, ...interpretation.concealedMeldGroups]) {
    if (group.kind !== AgariMeldGroupKind.Triplet) {
      continue;
    }
    const tripletTileId = group.tileIds[0];
    if (tripletTileId === undefined) {
      continue;
    }
    if (ruleset.getAgariCanonicalTileId(tripletTileId) === canonicalTripletTileId) {
      return true;
    }
  }
  return false;
}
