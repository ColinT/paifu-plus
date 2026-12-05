import { DRAGON_SCORING_TILES } from '../../scoring-tile.js';
import { Yaku } from '@paifu/game-protocol';
import { dragonTripletCount } from '../patterns.js';
import type { YakuChecker } from '../yaku-checker.js';

export const littleThreeDragonsChecker: YakuChecker = {
  yaku: Yaku.LittleThreeDragons,
  matchCount({ parsed, triplets }) {
    return dragonTripletCount(triplets) === 2 && DRAGON_SCORING_TILES.includes(parsed.pair) ? 1 : 0;
  },
};
