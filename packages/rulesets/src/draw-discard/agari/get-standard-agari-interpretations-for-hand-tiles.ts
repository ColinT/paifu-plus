import type { AgariYakuContext } from '../yaku/agari-yaku-context.js';
import type { StandardAgariInterpretation } from './agari-interpretation.js';
import { getHandTileIdsFromHandTiles } from './get-hand-tile-ids-from-hand-tiles.js';
import { getStandardAgariInterpretations } from './get-standard-agari-interpretations.js';
import type { HandTile } from './hand-tile.js';

export function getStandardAgariInterpretationsForHandTiles(
  handTiles: readonly HandTile[],
  context: AgariYakuContext,
): readonly StandardAgariInterpretation[] {
  const agariHandTileIds = getHandTileIdsFromHandTiles(handTiles);
  return getStandardAgariInterpretations(
    context.player.concealedTileIds,
    context.extraWinningTileId,
    context.player.melds,
    agariHandTileIds,
  );
}