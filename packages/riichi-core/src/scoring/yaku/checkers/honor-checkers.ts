import { Yaku } from '@paifu/game-protocol';
import { DRAGON_SCORING_TILES, windToScoringTile } from '../../scoring-tile.js';
import type { YakuChecker } from '../yaku-checker.js';
import { littleThreeDragonsChecker } from './little-three-dragons-checker.js';

export const dragonTripletChecker: YakuChecker = {
  yaku: Yaku.DragonTriplet,
  matchCount({ triplets }) {
    return triplets.filter((triplet) => DRAGON_SCORING_TILES.includes(triplet.anchor)).length;
  },
};

export const prevalentWindChecker: YakuChecker = {
  yaku: Yaku.PrevalentWind,
  matchCount({ triplets, win }) {
    const roundWindTile = windToScoringTile(win.roundWind);
    return triplets.filter((triplet) => triplet.anchor === roundWindTile).length;
  },
};

export const seatWindChecker: YakuChecker = {
  yaku: Yaku.SeatWind,
  matchCount({ triplets, win }) {
    const seatWindTile = windToScoringTile(win.seatWind);
    return triplets.filter((triplet) => triplet.anchor === seatWindTile).length;
  },
};

export const honorCheckers: readonly YakuChecker[] = [
  dragonTripletChecker,
  littleThreeDragonsChecker,
  prevalentWindChecker,
  seatWindChecker,
];
