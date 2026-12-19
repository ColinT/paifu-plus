import { type KyokuState, type OriginalSeat, type TileId } from '@paifu/riichi-core';
import { getAgariCanonicalTileId } from './agari/agari-canonical-tile-id.js';
import { getAgariTileCountsForHandTileIds } from './agari/agari-tile-counts.js';
import { isChiitoitsuAgariEnabledForChiitoitsuMode } from './agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import { getPlayerHandDiscardTileIdsForFuriten } from './get-player-hand-discard-tile-ids-for-furiten.js';
import { getTenpaiWaitCanonicalTileIds } from './get-tenpai-wait-canonical-tile-ids.js';

function isWaitMatchedByHandDiscard(
  waitCanonicalTileId: TileId,
  handDiscardTileId: TileId,
): boolean {
  return getAgariCanonicalTileId(handDiscardTileId) === waitCanonicalTileId;
}

/** True when a current wait tile was discarded by this seat (including tiles opponents called). */
export function isPlayerInTileFuriten(kyoku: KyokuState, originalSeat: OriginalSeat): boolean {
  const player = kyoku.players[originalSeat];
  const waitCanonicalTileIds = getTenpaiWaitCanonicalTileIds(
    getAgariTileCountsForHandTileIds(player.concealedTileIds),
    player.melds.length,
    isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode),
  );
  if (waitCanonicalTileIds.length === 0) {
    return false;
  }
  const handDiscardTileIds = getPlayerHandDiscardTileIdsForFuriten(kyoku, originalSeat);
  for (const waitCanonicalTileId of waitCanonicalTileIds) {
    for (const handDiscardTileId of handDiscardTileIds) {
      if (isWaitMatchedByHandDiscard(waitCanonicalTileId, handDiscardTileId)) {
        return true;
      }
    }
  }
  return false;
}
