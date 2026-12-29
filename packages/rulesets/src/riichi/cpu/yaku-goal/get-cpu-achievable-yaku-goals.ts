import { Yaku } from '@paifu/game-protocol';
import type { MatchRuleset } from '@paifu/riichi-core';
import { isCpuCallPlanningSituationYaku } from './cpu-yaku-goal-situation-yaku.js';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';
import {
  isCpuMenzenYakuGoalStillPossible,
  isCpuOpenYakuGoalStillPossible,
} from './is-cpu-yaku-goal-still-possible.js';

export function getCpuAchievableClosedYakuGoals(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): readonly Yaku[] {
  if (!context.isMenzen) {
    return [];
  }
  const goals: Yaku[] = [];
  for (const definition of ruleset.agariYakuDefinitions) {
    if (definition.closedHan <= 0) {
      continue;
    }
    if (isCpuCallPlanningSituationYaku(definition.yaku)) {
      continue;
    }
    if (isCpuMenzenYakuGoalStillPossible(definition.yaku, ruleset, context)) {
      goals.push(definition.yaku);
    }
  }
  return goals;
}

export function getCpuAchievableOpenYakuGoals(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): readonly Yaku[] {
  const goals: Yaku[] = [];
  for (const definition of ruleset.agariYakuDefinitions) {
    if (definition.openHan <= 0) {
      continue;
    }
    if (isCpuCallPlanningSituationYaku(definition.yaku)) {
      continue;
    }
    if (isCpuOpenYakuGoalStillPossible(definition.yaku, ruleset, context)) {
      goals.push(definition.yaku);
    }
  }
  return goals;
}
