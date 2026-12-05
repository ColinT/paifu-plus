import { DRAGON_TILES } from '../constants.js';
import { Yaku } from '@paifu/game-protocol';
import { dragonTripletCount } from '../patterns.js';
import type { YakuChecker } from '../yaku-checker.js';

const DRAGONS = DRAGON_TILES as readonly number[];

export const littleThreeDragonsChecker: YakuChecker = {
  yaku: Yaku.LittleThreeDragons,
  matchCount({ parsed, triplets }) {
    return dragonTripletCount(triplets) === 2 && DRAGONS.includes(parsed.pair) ? 1 : 0;
  },
};
