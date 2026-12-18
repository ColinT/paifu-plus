import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { isSimpleAgariTile } from '../agari/agari-tile-sets.js';
import type { AgariYakuCheckerAnyKind } from './agari-yaku-checker.js';
import { getAgariHandTileIds } from './agari-yaku-context.js';

export const checkAllSimplesYaku: AgariYakuCheckerAnyKind = (
  context,
  interpretation,
): HandEndYakuLine | null => {
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return null;
  }
  const handTileIds = getAgariHandTileIds(context);
  if (handTileIds.length === 0) {
    return null;
  }
  if (!handTileIds.every((tileId) => isSimpleAgariTile(tileId))) {
    return null;
  }
  return { yaku: Yaku.AllSimples, han: 1 };
};
