import type { TileId } from '@paifu/tiles';
import { AGARI_CANONICAL_TILE_IDS_IN_ORDER } from './agari-canonical-tile-id.js';
import { getAgariTileCountsForHandTileIds } from './agari-tile-counts.js';
import type { AgariHandPair, HandTile } from './hand-tile.js';

function getTileIdsFromHandTiles(handTiles: readonly HandTile[]): readonly TileId[] {
  const tileIds: TileId[] = [];
  for (const handTile of handTiles) {
    tileIds.push(handTile.tileId);
  }
  return tileIds;
}

/** Multiset pairs in canonical agari tile space (two identical tiles = one pair entry). */
export function getPairs(handTiles: readonly HandTile[]): readonly AgariHandPair[] {
  const counts = getAgariTileCountsForHandTileIds(getTileIdsFromHandTiles(handTiles));
  const pairs: AgariHandPair[] = [];
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    let remaining = counts.get(canonicalTileId) ?? 0;
    while (remaining >= 2) {
      pairs.push({ tileId: canonicalTileId });
      remaining -= 2;
    }
  }
  return pairs;
}
