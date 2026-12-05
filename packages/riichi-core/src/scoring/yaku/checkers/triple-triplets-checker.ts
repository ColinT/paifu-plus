import { Yaku } from '@paifu/game-protocol';
import { hasSanshokuTriplets } from '../patterns.js';
import type { YakuChecker } from '../yaku-checker.js';

export const tripleTripletsChecker: YakuChecker = {
  yaku: Yaku.TripleTriplets,
  matchCount({ triplets }) {
    return hasSanshokuTriplets(triplets) ? 1 : 0;
  },
};
