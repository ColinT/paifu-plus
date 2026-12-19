import type { TileId } from '@paifu/tiles';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';

export function getCanonicalKokushiMusouTileIdsForRuleset(
  ruleset: DrawDiscardRuleset,
): readonly TileId[] {
  const seen = new Set<TileId>();
  const tileIds: TileId[] = [];
  for (const tileId of ruleset.kokushiMusouTileIds) {
    const canonicalTileId = ruleset.getAgariCanonicalTileId(tileId);
    if (seen.has(canonicalTileId)) {
      continue;
    }
    seen.add(canonicalTileId);
    tileIds.push(canonicalTileId);
  }
  return tileIds;
}
