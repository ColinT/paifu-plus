import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { isSimpleAgariTile } from '../agari/agari-tile-sets.js';
import type { AgariYakuCheckerAnyKind } from './agari-yaku-checker.js';
import { getAgariHandTileIds } from './agari-yaku-context.js';

export const checkAllSimplesYaku: AgariYakuCheckerAnyKind = (context, interpretation): boolean => {
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  const handTileIds = getAgariHandTileIds(context);
  if (handTileIds.length === 0) {
    return false;
  }
  return handTileIds.every((tileId) => isSimpleAgariTile(tileId));
};
