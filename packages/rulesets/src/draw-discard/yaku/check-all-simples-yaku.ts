import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import { isSimpleAgariTile } from './agari-tile-kind.js';
import { getAgariHandTileIds } from './agari-yaku-hand-tiles.js';
import type { AgariYakuChecker } from './agari-yaku-checker.js';

export const checkAllSimplesYaku: AgariYakuChecker = (context) => {
  const handTileIds = getAgariHandTileIds(context);
  if (handTileIds.length === 0) {
    return null;
  }
  if (!handTileIds.every((tileId) => isSimpleAgariTile(tileId))) {
    return null;
  }
  return { yaku: Yaku.AllSimples, han: 1 };
};
