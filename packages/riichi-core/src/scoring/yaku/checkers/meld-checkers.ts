import { SetKind } from '../../set-kind.js';
import { Yaku } from '@paifu/game-protocol';
import type { YakuChecker } from '../yaku-checker.js';
import {
  dragonTripletCount,
  hasIttsuu,
  hasSanshokuSequences,
  hasSanshokuTriplets,
} from '../patterns.js';
import { DRAGON_TILES } from '../constants.js';

const DRAGONS = DRAGON_TILES as readonly number[];

export const sanshokuSequenceChecker: YakuChecker = {
  yaku: Yaku.MixedTripleSequence,
  matchCount({ sequences }) {
    return hasSanshokuSequences(sequences) ? 1 : 0;
  },
};

export const sanshokuTripletChecker: YakuChecker = {
  yaku: Yaku.TripleTriplets,
  matchCount({ triplets }) {
    return hasSanshokuTriplets(triplets) ? 1 : 0;
  },
};

export const ittsuuChecker: YakuChecker = {
  yaku: Yaku.Straight,
  matchCount({ sequences }) {
    return hasIttsuu(sequences) ? 1 : 0;
  },
};

export const sanankouChecker: YakuChecker = {
  yaku: Yaku.ThreeConcealedTriplets,
  matchCount({ triplets }) {
    return triplets.filter((triplet) => !triplet.open).length === 3 ? 1 : 0;
  },
};

export const sankantsuChecker: YakuChecker = {
  yaku: Yaku.ThreeQuads,
  matchCount({ parsed }) {
    return parsed.sets.filter((set) => set.kind === SetKind.Kan).length === 3 ? 1 : 0;
  },
};

export const shousangenChecker: YakuChecker = {
  yaku: Yaku.LittleThreeDragons,
  matchCount({ parsed, triplets }) {
    return dragonTripletCount(triplets) === 2 && DRAGONS.includes(parsed.pair) ? 1 : 0;
  },
};

export const meldPatternCheckers: readonly YakuChecker[] = [
  sanshokuSequenceChecker,
  sanshokuTripletChecker,
  ittsuuChecker,
  sanankouChecker,
  sankantsuChecker,
  shousangenChecker,
];
