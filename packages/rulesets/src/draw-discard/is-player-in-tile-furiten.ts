import { type KyokuState, type OriginalSeat, type TileId } from '@paifu/riichi-core';
import { getAgariCanonicalTileId } from './agari/agari-canonical-tile-id.js';
import { getPlayerHandDiscardTileIdsForFuriten } from './get-player-hand-discard-tile-ids-for-furiten.js';
import { getTenpaiWaitCanonicalTileIdsForPlayer } from './is-player-tenpai.js';

/** True when a current wait tile was discarded by this seat (including tiles opponents called). */
export function isPlayerInTileFuriten(kyoku: KyokuState, originalSeat: OriginalSeat): boolean {
  const waitCanonicalTileIds = getTenpaiWaitCanonicalTileIdsForPlayer(kyoku, originalSeat);
  if (waitCanonicalTileIds.length === 0) {
    return false;
  }
  const handDiscardCanonicalTileIds = new Set<TileId>(
    getPlayerHandDiscardTileIdsForFuriten(kyoku, originalSeat).map(getAgariCanonicalTileId),
  );
  for (const waitCanonicalTileId of waitCanonicalTileIds) {
    if (handDiscardCanonicalTileIds.has(waitCanonicalTileId)) {
      return true;
    }
  }
  return false;
}
