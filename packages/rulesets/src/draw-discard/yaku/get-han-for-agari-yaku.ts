import { Yaku } from '@paifu/game-protocol';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const FIXED_HAN_BY_YAKU: Readonly<Record<Yaku, number | null>> = {
  [Yaku.AllGreen]: null,
  [Yaku.AllHonors]: null,
  [Yaku.AllSimples]: 1,
  [Yaku.AllTerminals]: null,
  [Yaku.AllTerminalsAndHonors]: null,
  [Yaku.AllTriplets]: null,
  [Yaku.BigFourWinds]: null,
  [Yaku.BigThreeDragons]: null,
  [Yaku.Chankan]: null,
  [Yaku.Chanta]: null,
  [Yaku.ClosedTsumo]: 1,
  [Yaku.Dora]: null,
  [Yaku.DoubleRiichi]: null,
  [Yaku.DragonTriplet]: null,
  [Yaku.FourConcealedTriplets]: null,
  [Yaku.FourQuads]: null,
  [Yaku.FullFlush]: null,
  [Yaku.HalfFlush]: null,
  [Yaku.Haitei]: null,
  [Yaku.Houtei]: null,
  [Yaku.Ippatsu]: null,
  [Yaku.Iipeikou]: 1,
  [Yaku.Junchan]: null,
  [Yaku.LittleFourWinds]: null,
  [Yaku.LittleThreeDragons]: null,
  [Yaku.MixedTripleSequence]: null,
  [Yaku.OpenRiichi]: null,
  [Yaku.OpenRiichiDealIn]: null,
  [Yaku.NineGates]: null,
  [Yaku.Pinfu]: null,
  [Yaku.PrevalentWind]: null,
  [Yaku.Riichi]: null,
  [Yaku.Rinshan]: null,
  [Yaku.Ryanpeikou]: 3,
  [Yaku.SeatWind]: null,
  [Yaku.SevenPairs]: 2,
  [Yaku.Straight]: null,
  [Yaku.ThreeConcealedTriplets]: null,
  [Yaku.ThreeQuads]: null,
  [Yaku.ThirteenOrphans]: 13,
  [Yaku.TripleTriplets]: null,
};

export function getHanForAgariYaku(
  yaku: Yaku,
  _context: AgariYakuContext,
  interpretation: AgariInterpretation,
): number {
  if (yaku === Yaku.Chanta) {
    if (interpretation.kind !== AgariInterpretationKind.Standard) {
      throw new Error('chanta han requires a standard agari interpretation');
    }
    return interpretation.openMeldGroups.length > 0 ? 1 : 2;
  }
  if (yaku === Yaku.Junchan) {
    if (interpretation.kind !== AgariInterpretationKind.Standard) {
      throw new Error('junchan han requires a standard agari interpretation');
    }
    return interpretation.openMeldGroups.length > 0 ? 2 : 3;
  }
  const fixedHan = FIXED_HAN_BY_YAKU[yaku];
  if (fixedHan === null) {
    throw new Error(`agari yaku han is not defined for ${yaku as string}`);
  }
  return fixedHan;
}
