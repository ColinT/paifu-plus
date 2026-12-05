import { Yaku } from '@paifu/game-protocol';
import { hasIttsuu } from '../patterns.js';
import type { YakuChecker } from '../yaku-checker.js';

export const straightChecker: YakuChecker = {
  yaku: Yaku.Straight,
  matchCount({ sequences }) {
    return hasIttsuu(sequences) ? 1 : 0;
  },
};
