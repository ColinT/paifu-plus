import type { TileId } from '@paifu/tiles';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import { getCanonicalTileIdsForNumberedSuit, type NumberedSuit } from './numbered-suit.js';
import type { HandTile } from './hand-tile.js';

/** Canonical tile ids for one numbered suit, with multiplicity (one entry per physical hand tile). */
export function getSuitedTiles(
  handTiles: readonly HandTile[],
  suit: NumberedSuit,
  ruleset: DrawDiscardRuleset,
): readonly TileId[] {
  const suitTileIdSet = new Set(getCanonicalTileIdsForNumberedSuit(suit));
  const suitedTiles: TileId[] = [];
  for (const handTile of handTiles) {
    const canonicalTileId = ruleset.getAgariCanonicalTileId(handTile.tileId);
    if (suitTileIdSet.has(canonicalTileId)) {
      suitedTiles.push(canonicalTileId);
    }
  }
  return suitedTiles;
}
