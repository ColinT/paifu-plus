import { getAgariCanonicalTileId, getDoraTileIdForIndicator } from '@paifu/rulesets';
import type { TileId } from '@paifu/tiles';

export function isHandEndDisplayTileDora(
  tileId: TileId,
  indicatorTileIds: readonly TileId[],
): boolean {
  const handCanonical = getAgariCanonicalTileId(tileId);
  for (const indicatorTileId of indicatorTileIds) {
    const doraTileId = getDoraTileIdForIndicator(indicatorTileId);
    if (handCanonical === getAgariCanonicalTileId(doraTileId)) {
      return true;
    }
  }
  return false;
}
