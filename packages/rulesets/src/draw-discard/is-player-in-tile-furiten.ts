import type { KyokuState, MatchRuleset, OriginalSeat } from '@paifu/riichi-core';
import { getPlayerHandDiscardTileIdsForFuriten } from './get-player-hand-discard-tile-ids-for-furiten.js';
import { getTenpaiWaitCanonicalTileIdsForPlayer } from './is-player-tenpai.js';

export function isPlayerInTileFuriten(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  ruleset: MatchRuleset,
): boolean {
  const waitCanonicalTileIds = getTenpaiWaitCanonicalTileIdsForPlayer(kyoku, originalSeat, ruleset);
  const discardedCanonicalTileIds = new Set(
    getPlayerHandDiscardTileIdsForFuriten(kyoku, originalSeat).map(ruleset.getAgariCanonicalTileId),
  );
  return waitCanonicalTileIds.some((tileId) => discardedCanonicalTileIds.has(tileId));
}
