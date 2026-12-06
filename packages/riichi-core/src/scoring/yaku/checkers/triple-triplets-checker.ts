import { Yaku } from '@paifu/game-protocol';
import type { YakuChecker } from '../yaku-checker.js';

export const tripleTripletsChecker: YakuChecker = {
  yaku: Yaku.TripleTriplets,
  matchCount({ triplets, shape }) {
    return shape.hasSanshokuTriplets(triplets) ? 1 : 0;
  },
};
