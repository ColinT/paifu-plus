import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { isSimpleAgariTile } from '../agari/agari-tile-sets.js';
import type { AgariYakuCheckerParams } from './agari-yaku-definition.js';
import { getAgariHandTileIds } from './agari-yaku-context.js';

export function checkAllSimplesYaku(params: AgariYakuCheckerParams): boolean {
  const { context, interpretation } = params;
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  const handTileIds = getAgariHandTileIds(context);
  if (handTileIds.length === 0) {
    return false;
  }
  return handTileIds.every((tileId) => isSimpleAgariTile(tileId));
}
