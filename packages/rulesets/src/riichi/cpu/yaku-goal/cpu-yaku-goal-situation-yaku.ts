import { Yaku } from '@paifu/game-protocol';

const CPU_CALL_PLANNING_SITUATION_YAKU: ReadonlySet<Yaku> = new Set([
  Yaku.ClosedTsumo,
  Yaku.Riichi,
  Yaku.Ippatsu,
  Yaku.Haitei,
  Yaku.Houtei,
  Yaku.Rinshan,
  Yaku.Chankan,
  Yaku.DoubleRiichi,
  Yaku.Dora,
  Yaku.OpenRiichi,
  Yaku.OpenRiichiDealIn,
]);

export function isCpuCallPlanningSituationYaku(yaku: Yaku): boolean {
  return CPU_CALL_PLANNING_SITUATION_YAKU.has(yaku);
}
