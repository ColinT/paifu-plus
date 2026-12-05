import { DRAGON_TILES } from '../constants.js';
import { Yaku } from '@paifu/game-protocol';
import type { YakuChecker } from '../yaku-checker.js';
import { littleThreeDragonsChecker } from './little-three-dragons-checker.js';

const DRAGONS = DRAGON_TILES as readonly number[];

export const dragonTripletChecker: YakuChecker = {
  yaku: Yaku.DragonTriplet,
  matchCount({ triplets }) {
    return triplets.filter((triplet) => DRAGONS.includes(triplet.start)).length;
  },
};

export const prevalentWindChecker: YakuChecker = {
  yaku: Yaku.PrevalentWind,
  matchCount({ triplets, win }) {
    return triplets.filter((triplet) => triplet.start === win.roundWind).length;
  },
};

export const seatWindChecker: YakuChecker = {
  yaku: Yaku.SeatWind,
  matchCount({ triplets, win }) {
    return triplets.filter((triplet) => triplet.start === win.seatWind && triplet.start >= 27)
      .length;
  },
};

export const honorCheckers: readonly YakuChecker[] = [
  dragonTripletChecker,
  littleThreeDragonsChecker,
  prevalentWindChecker,
  seatWindChecker,
];
