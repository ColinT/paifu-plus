import type { Yaku } from '@paifu/game-protocol';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';
import {
  getCpuAchievableClosedYakuGoals,
  getCpuAchievableOpenYakuGoals,
} from './get-cpu-achievable-yaku-goals.js';

const CPU_SHAPE_VALUE_SCALE = 10_000;

function getHanWeightForGoals(
  ruleset: MatchRuleset,
  goals: readonly Yaku[],
  isOpenAxis: boolean,
): number {
  let hanSum = 0;
  for (const definition of ruleset.agariYakuDefinitions) {
    if (!goals.includes(definition.yaku)) {
      continue;
    }
    hanSum += isOpenAxis ? definition.openHan : definition.closedHan;
  }
  return hanSum;
}

export function getCpuClosedHandPlanningValue(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
  closedShapeShanten: number,
  ukeire: number,
): number {
  const goals = getCpuAchievableClosedYakuGoals(ruleset, context);
  const hanWeight = getHanWeightForGoals(ruleset, goals, false);
  const shapeTerm = (8 - closedShapeShanten) * CPU_SHAPE_VALUE_SCALE;
  return hanWeight * CPU_SHAPE_VALUE_SCALE + shapeTerm + ukeire;
}

export function getCpuOpenHandPlanningValue(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
  openShapeShanten: number,
  ukeire: number,
): number {
  const goals = getCpuAchievableOpenYakuGoals(ruleset, context);
  const hanWeight = getHanWeightForGoals(ruleset, goals, true);
  const shapeTerm = (8 - openShapeShanten) * CPU_SHAPE_VALUE_SCALE;
  return hanWeight * CPU_SHAPE_VALUE_SCALE + shapeTerm + ukeire;
}
