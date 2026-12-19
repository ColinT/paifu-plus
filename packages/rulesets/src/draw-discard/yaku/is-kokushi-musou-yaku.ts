import type { TileId } from '@paifu/tiles';
import { getPairs } from '../agari/get-pairs.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import { HandTileExposure, type HandTile } from '../agari/hand-tile.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isKokushiMusouYaku(
  handTiles: readonly HandTile[],
  ruleset: DrawDiscardRuleset,
  _context?: AgariYakuContext,
): boolean {
  for (const handTile of handTiles) {
    if (handTile.exposure === HandTileExposure.Open) {
      return false;
    }
  }

  const pairs = getPairs(handTiles);
  const canonicalKokushiMusouTileIds: TileId[] = [
    ...new Set(
      ruleset.kokushiMusouTileIds.map((tileId) => ruleset.getAgariCanonicalTileId(tileId)),
    ),
  ];
  const kokushiMusouTileIdSet = new Set(canonicalKokushiMusouTileIds);

  const isPairValid =
    pairs.length === 1 && pairs.some((pair) => kokushiMusouTileIdSet.has(pair.tileId));

  const canonicalHandTileIds = handTiles.map((handTile) =>
    ruleset.getAgariCanonicalTileId(handTile.tileId),
  );
  const isAllKokushiMusouTilesPresent = canonicalKokushiMusouTileIds.every((kokushiMusouTileId) =>
    canonicalHandTileIds.includes(kokushiMusouTileId),
  );

  for (const canonicalHandTileId of canonicalHandTileIds) {
    if (!kokushiMusouTileIdSet.has(canonicalHandTileId)) {
      return false;
    }
  }

  return isPairValid && isAllKokushiMusouTilesPresent;
}
