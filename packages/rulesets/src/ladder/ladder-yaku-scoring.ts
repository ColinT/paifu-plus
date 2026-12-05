import { Yaku } from '@paifu/game-protocol';
import {
  standardConditionalSituationCheckers,
  standardRiichiYakuCheckers,
  yakumanCheckers,
  conditionalOpenRiichiChecker,
  openRiichiDealInYakumanChecker,
  type YakuCheckContext,
  type YakuScoringPolicy,
} from '@paifu/riichi-core';

const YAKUMAN_YAKU = new Set<Yaku>([
  Yaku.ThirteenOrphans,
  Yaku.FourConcealedTriplets,
  Yaku.BigThreeDragons,
  Yaku.BigFourWinds,
  Yaku.LittleFourWinds,
  Yaku.AllHonors,
  Yaku.AllTerminals,
  Yaku.AllGreen,
  Yaku.NineGates,
  Yaku.FourQuads,
  Yaku.OpenRiichiDealIn,
]);

const FLAT_HAN: Partial<Record<Yaku, number>> = {
  [Yaku.Riichi]: 1,
  [Yaku.DoubleRiichi]: 2,
  [Yaku.OpenRiichi]: 2,
  [Yaku.Ippatsu]: 1,
  [Yaku.ClosedTsumo]: 1,
  [Yaku.Haitei]: 1,
  [Yaku.Houtei]: 1,
  [Yaku.Rinshan]: 1,
  [Yaku.Chankan]: 1,
  [Yaku.AllSimples]: 1,
  [Yaku.Pinfu]: 1,
  [Yaku.Iipeikou]: 1,
  [Yaku.Ryanpeikou]: 3,
  [Yaku.AllTriplets]: 2,
  [Yaku.DragonTriplet]: 1,
  [Yaku.PrevalentWind]: 1,
  [Yaku.SeatWind]: 1,
  [Yaku.MixedTripleSequence]: 1,
  [Yaku.TripleTriplets]: 2,
  [Yaku.Straight]: 1,
  [Yaku.ThreeConcealedTriplets]: 2,
  [Yaku.ThreeQuads]: 2,
  [Yaku.LittleThreeDragons]: 2,
  [Yaku.AllTerminalsAndHonors]: 2,
  [Yaku.Chanta]: 1,
  [Yaku.Junchan]: 2,
  [Yaku.HalfFlush]: 2,
  [Yaku.FullFlush]: 5,
  [Yaku.SevenPairs]: 2,
  [Yaku.ThirteenOrphans]: 13,
  [Yaku.OpenRiichiDealIn]: 13,
};

export function ladderHanFor(yaku: Yaku, context: YakuCheckContext): number {
  switch (yaku) {
    case Yaku.MixedTripleSequence:
      return context.open ? 1 : 2;
    case Yaku.Straight:
      return context.open ? 1 : 2;
    case Yaku.Chanta:
      return context.open ? 1 : 2;
    case Yaku.Junchan:
      return context.open ? 2 : 3;
    case Yaku.HalfFlush:
      return context.open ? 2 : 3;
    case Yaku.FullFlush:
      return context.open ? 5 : 6;
    default:
      return FLAT_HAN[yaku] ?? (YAKUMAN_YAKU.has(yaku) ? 13 : 0);
  }
}

/** Ladder: open-riichi deal-in yakuman unless loser proves every discard was furiten deal-in. */
const ladderOpenRiichiDealInYakuman = openRiichiDealInYakumanChecker({
  enabled: true,
  allowProofDefense: true,
});

export const ladderYakuScoring: YakuScoringPolicy = {
  standardCheckers: standardRiichiYakuCheckers,
  yakumanCheckers,
  conditionalCheckers: [...standardConditionalSituationCheckers, conditionalOpenRiichiChecker],
  conditionalYakumanCheckers: [ladderOpenRiichiDealInYakuman],
  hanFor: ladderHanFor,
  countsAsYakuman: (yaku) => YAKUMAN_YAKU.has(yaku),
};
