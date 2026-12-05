import { SetKind } from '../../set-kind.js';
import { Yaku } from '@paifu/game-protocol';
import {
  GREEN_SCORING_TILE_SET,
  isHonorScoringTile,
  isSuitedScoringTile,
  isTerminalScoringTile,
  scoringTileToWind,
} from '../../scoring-tile.js';
import type { YakuChecker } from '../yaku-checker.js';
import { dragonTripletCount, isChuurenPoutou, windTripletCount } from '../patterns.js';

export const suuankouChecker: YakuChecker = {
  yaku: Yaku.FourConcealedTriplets,
  matchCount({ triplets }) {
    const concealed = triplets.filter((triplet) => !triplet.open);
    return triplets.length === 4 && concealed.length === 4 ? 1 : 0;
  },
};

export const daisangenChecker: YakuChecker = {
  yaku: Yaku.BigThreeDragons,
  matchCount({ triplets }) {
    return dragonTripletCount(triplets) === 3 ? 1 : 0;
  },
};

export const bigFourWindsChecker: YakuChecker = {
  yaku: Yaku.BigFourWinds,
  matchCount({ triplets }) {
    return windTripletCount(triplets) === 4 ? 1 : 0;
  },
};

export const littleFourWindsChecker: YakuChecker = {
  yaku: Yaku.LittleFourWinds,
  matchCount({ parsed, triplets }) {
    const winds = windTripletCount(triplets);
    const windPair = scoringTileToWind(parsed.pair) !== null;
    return winds === 3 && windPair ? 1 : 0;
  },
};

export const tsuuiisouChecker: YakuChecker = {
  yaku: Yaku.AllHonors,
  matchCount({ tiles }) {
    return tiles.every(isHonorScoringTile) ? 1 : 0;
  },
};

export const chinroutouChecker: YakuChecker = {
  yaku: Yaku.AllTerminals,
  matchCount({ tiles }) {
    return tiles.every((tile) => isSuitedScoringTile(tile) && isTerminalScoringTile(tile)) ? 1 : 0;
  },
};

export const ryuuiisouChecker: YakuChecker = {
  yaku: Yaku.AllGreen,
  matchCount({ tiles }) {
    return tiles.every((tile) => GREEN_SCORING_TILE_SET.has(tile)) ? 1 : 0;
  },
};

export const chuurenPoutouChecker: YakuChecker = {
  yaku: Yaku.NineGates,
  matchCount({ parsed, tiles, menzen }) {
    return menzen && isChuurenPoutou(parsed, tiles) ? 1 : 0;
  },
};

export const suukantsuChecker: YakuChecker = {
  yaku: Yaku.FourQuads,
  matchCount({ parsed }) {
    return parsed.sets.filter((set) => set.kind === SetKind.Kan).length === 4 ? 1 : 0;
  },
};

export const yakumanCheckers: readonly YakuChecker[] = [
  suuankouChecker,
  daisangenChecker,
  bigFourWindsChecker,
  littleFourWindsChecker,
  tsuuiisouChecker,
  chinroutouChecker,
  ryuuiisouChecker,
  chuurenPoutouChecker,
  suukantsuChecker,
];
