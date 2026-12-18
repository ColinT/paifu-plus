import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import type { AgariYakuChecker } from './agari-yaku-checker.js';
import { evaluateChantaOrJunchanYakuLine } from './evaluate-chanta-junchan-yaku.js';

export const checkJunchanYaku: AgariYakuChecker = (context): HandEndYakuLine | null => {
  const line = evaluateChantaOrJunchanYakuLine(context);
  if (line === null || line.yaku !== Yaku.Junchan) {
    return null;
  }
  return line;
};
