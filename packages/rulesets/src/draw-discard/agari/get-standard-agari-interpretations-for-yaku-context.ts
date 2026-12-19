import type { AgariYakuContext } from '../yaku/agari-yaku-context.js';
import { getAgariHandTileIds } from '../yaku/agari-yaku-context.js';
import type { StandardAgariInterpretation } from './agari-interpretation.js';
import { getStandardAgariInterpretations } from './get-standard-agari-interpretations.js';

export function getStandardAgariInterpretationsForYakuContext(
  context: AgariYakuContext,
): readonly StandardAgariInterpretation[] {
  const agariHandTileIds = getAgariHandTileIds(context);
  return getStandardAgariInterpretations(
    context.player.concealedTileIds,
    context.extraWinningTileId,
    context.player.melds,
    agariHandTileIds,
  );
}
