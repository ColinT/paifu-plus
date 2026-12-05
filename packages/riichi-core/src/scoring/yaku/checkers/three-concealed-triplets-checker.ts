import { Yaku } from '@paifu/game-protocol';
import type { YakuChecker } from '../yaku-checker.js';

export const threeConcealedTripletsChecker: YakuChecker = {
  yaku: Yaku.ThreeConcealedTriplets,
  matchCount({ triplets }) {
    return triplets.filter((triplet) => !triplet.open).length === 3 ? 1 : 0;
  },
};
