import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import type { AgariYakuChecker } from './agari-yaku-checker.js';

export const checkClosedTsumoYaku: AgariYakuChecker = (context) => {
  if (!context.isTsumo || context.player.melds.length > 0) {
    return null;
  }
  return { yaku: Yaku.ClosedTsumo, han: 1 };
};
