import { Yaku } from '@paifu/game-protocol';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';
import {
  isCpuChinitsuYakuGoalStillPossible,
  isCpuHonitsuYakuGoalStillPossible,
} from './is-cpu-flush-yaku-goal-still-possible.js';
import { isCpuChiitoitsuYakuGoalStillPossible } from './is-cpu-chiitoitsu-yaku-goal-still-possible.js';
import { isCpuPinfuYakuGoalStillPossible } from './is-cpu-pinfu-yaku-goal-still-possible.js';
import { isCpuSanshokuDoujunYakuGoalStillPossible } from './is-cpu-sanshoku-doujun-yaku-goal-still-possible.js';
import { isCpuTanyaoYakuGoalStillPossible } from './is-cpu-tanyao-yaku-goal-still-possible.js';
import { isCpuToitoiYakuGoalStillPossible } from './is-cpu-toitoi-yaku-goal-still-possible.js';
import {
  isCpuBakazeYakuGoalStillPossible,
  isCpuJikazeYakuGoalStillPossible,
  isCpuSangenYakuGoalStillPossible,
} from './is-cpu-yakuhai-yaku-goal-still-possible.js';

export function isCpuMenzenYakuGoalStillPossible(
  yaku: Yaku,
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  if (!context.isMenzen) {
    return false;
  }
  return isCpuOpenOrMenzenYakuGoalStillPossible(yaku, ruleset, context);
}

export function isCpuOpenYakuGoalStillPossible(
  yaku: Yaku,
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  return isCpuOpenOrMenzenYakuGoalStillPossible(yaku, ruleset, context);
}

function isCpuOpenOrMenzenYakuGoalStillPossible(
  yaku: Yaku,
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  switch (yaku) {
    case Yaku.AllSimples:
      return isCpuTanyaoYakuGoalStillPossible(ruleset, context);
    case Yaku.DragonTriplet:
      return isCpuSangenYakuGoalStillPossible(ruleset, context);
    case Yaku.SeatWind:
      return isCpuJikazeYakuGoalStillPossible(ruleset, context);
    case Yaku.PrevalentWind:
      return isCpuBakazeYakuGoalStillPossible(ruleset, context);
    case Yaku.SevenPairs:
      return isCpuChiitoitsuYakuGoalStillPossible(ruleset, context);
    case Yaku.Pinfu:
      return isCpuPinfuYakuGoalStillPossible(ruleset, context);
    case Yaku.HalfFlush:
      return isCpuHonitsuYakuGoalStillPossible(ruleset, context);
    case Yaku.FullFlush:
      return isCpuChinitsuYakuGoalStillPossible(ruleset, context);
    case Yaku.AllTriplets:
      return isCpuToitoiYakuGoalStillPossible(ruleset, context);
    case Yaku.MixedTripleSequence:
      return isCpuSanshokuDoujunYakuGoalStillPossible(ruleset, context);
    default:
      return false;
  }
}
