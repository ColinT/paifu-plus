import { Yaku } from '@paifu/game-protocol';
import type { YakuChecker } from '../yaku-checker.js';

export const straightChecker: YakuChecker = {
  yaku: Yaku.Straight,
  matchCount({ sequences, shape }) {
    return shape.hasIttsuu(sequences) ? 1 : 0;
  },
};
