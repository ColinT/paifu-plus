import type { TileId } from '@paifu/tiles';
import type { DrawDiscardAgariScoringPolicy } from '../draw-discard-agari-scoring-policy.js';

export function getCanonicalKokushiMusouTileIdsForAgariScoring(
  agariScoring: DrawDiscardAgariScoringPolicy,
): readonly TileId[] {
  const seen = new Set<TileId>();
  const tileIds: TileId[] = [];
  for (const tileId of agariScoring.kokushiMusouTileIds) {
    const canonicalTileId = agariScoring.getAgariCanonicalTileId(tileId);
    if (seen.has(canonicalTileId)) {
      continue;
    }
    seen.add(canonicalTileId);
    tileIds.push(canonicalTileId);
  }
  return tileIds;
}
