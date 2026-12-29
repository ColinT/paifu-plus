import { CpuCharacterId } from '@paifu/game-protocol';
import type { CpuDecisionProfile } from '@paifu/riichi-core';

export const LADDER_CPU_DECISION_PROFILE: CpuDecisionProfile = {
  openCallOpenShapeTolerance: 1,
  closedToOpenPlanningValueMargin: 1,
  decisionRandomnessWeight: 4_000,
};

export function getLadderCpuDecisionProfile(cpuCharacterId: CpuCharacterId): CpuDecisionProfile {
  if (cpuCharacterId !== CpuCharacterId.Ladder) {
    throw new Error(`unsupported CPU character id ${cpuCharacterId as string}`);
  }
  return LADDER_CPU_DECISION_PROFILE;
}
