import { Yaku } from './yaku.js';

/**
 * Score UI labels: romaji only (defaults to each {@link Yaku} wire id). Overrides
 * shorten common wire ids where a shorter romaji label is conventional on score screens.
 */
const YAKU_DISPLAY_NAME_BY_YAKU: Record<Yaku, string> = {
  [Yaku.AllGreen]: Yaku.AllGreen,
  [Yaku.AllHonors]: Yaku.AllHonors,
  [Yaku.AllSimples]: Yaku.AllSimples,
  [Yaku.AllTerminals]: Yaku.AllTerminals,
  [Yaku.AllTerminalsAndHonors]: Yaku.AllTerminalsAndHonors,
  [Yaku.AllTriplets]: Yaku.AllTriplets,
  [Yaku.BigFourWinds]: Yaku.BigFourWinds,
  [Yaku.BigThreeDragons]: Yaku.BigThreeDragons,
  [Yaku.Chankan]: Yaku.Chankan,
  [Yaku.Chanta]: Yaku.Chanta,
  [Yaku.ClosedTsumo]: 'tsumo',
  [Yaku.Dora]: Yaku.Dora,
  [Yaku.DoubleRiichi]: 'daburi',
  [Yaku.DragonTriplet]: Yaku.DragonTriplet,
  [Yaku.FourConcealedTriplets]: Yaku.FourConcealedTriplets,
  [Yaku.FourQuads]: Yaku.FourQuads,
  [Yaku.FullFlush]: Yaku.FullFlush,
  [Yaku.HalfFlush]: Yaku.HalfFlush,
  [Yaku.Haitei]: Yaku.Haitei,
  [Yaku.Houtei]: Yaku.Houtei,
  [Yaku.Ippatsu]: Yaku.Ippatsu,
  [Yaku.Iipeikou]: Yaku.Iipeikou,
  [Yaku.Junchan]: Yaku.Junchan,
  [Yaku.LittleFourWinds]: Yaku.LittleFourWinds,
  [Yaku.LittleThreeDragons]: Yaku.LittleThreeDragons,
  [Yaku.MixedTripleSequence]: 'sanshoku',
  [Yaku.OpenRiichi]: Yaku.OpenRiichi,
  [Yaku.OpenRiichiDealIn]: Yaku.OpenRiichiDealIn,
  [Yaku.NineGates]: 'chuuren',
  [Yaku.Pinfu]: Yaku.Pinfu,
  [Yaku.PrevalentWind]: Yaku.PrevalentWind,
  [Yaku.Riichi]: Yaku.Riichi,
  [Yaku.Rinshan]: Yaku.Rinshan,
  [Yaku.Ryanpeikou]: Yaku.Ryanpeikou,
  [Yaku.SeatWind]: Yaku.SeatWind,
  [Yaku.SevenPairs]: Yaku.SevenPairs,
  [Yaku.Straight]: Yaku.Straight,
  [Yaku.ThreeConcealedTriplets]: Yaku.ThreeConcealedTriplets,
  [Yaku.ThreeQuads]: Yaku.ThreeQuads,
  [Yaku.ThirteenOrphans]: 'kokushi',
  [Yaku.TripleTriplets]: Yaku.TripleTriplets,
};

export function getYakuDisplayName(yaku: Yaku): string {
  return YAKU_DISPLAY_NAME_BY_YAKU[yaku];
}
