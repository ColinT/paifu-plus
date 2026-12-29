import type { TileId } from '@paifu/tiles';
import {
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  createEmptyAgariTileCounts,
} from '../agari/agari-canonical-tile-id.js';

export function cloneAgariTileCounts(counts: Map<TileId, number>): Map<TileId, number> {
  const copy = createEmptyAgariTileCounts();
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    copy.set(canonicalTileId, counts.get(canonicalTileId) ?? 0);
  }
  return copy;
}

export function getAgariTileCountSum(counts: Map<TileId, number>): number {
  let sum = 0;
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    sum += counts.get(canonicalTileId) ?? 0;
  }
  return sum;
}

export function getAgariCountsCacheKey(counts: Map<TileId, number>, meldCount: number): string {
  const parts: string[] = [String(meldCount)];
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    parts.push(String(counts.get(canonicalTileId) ?? 0));
  }
  return parts.join(',');
}
