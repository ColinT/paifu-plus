import { Yaku } from '@paifu/game-protocol';

/** Yaku that count as one yakuman each for limit and payments (13 han column in definitions). */
export const YAKUMAN_YAKU: ReadonlySet<Yaku> = new Set([
  Yaku.AllGreen,
  Yaku.AllHonors,
  Yaku.AllTerminals,
  Yaku.BigFourWinds,
  Yaku.BigThreeDragons,
  Yaku.FourConcealedTriplets,
  Yaku.FourQuads,
  Yaku.LittleFourWinds,
  Yaku.NineGates,
  Yaku.ThirteenOrphans,
]);

export function isYakumanYaku(yaku: Yaku): boolean {
  return YAKUMAN_YAKU.has(yaku);
}
