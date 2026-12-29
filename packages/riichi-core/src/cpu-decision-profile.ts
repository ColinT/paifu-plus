/** Tolerances and randomness for CPU tile decisions (ruleset supplies per {@link CpuCharacterId}). */
export type CpuDecisionProfile = {
  /** Max open-shape shanten regression allowed vs the relevant before-axis baseline. */
  readonly openCallOpenShapeTolerance: number;
  /** Open planning value must exceed closed/open before value by at least this margin (unless yakuhai lock-in). */
  readonly closedToOpenPlanningValueMargin: number;
  /**
   * Weight spread for weighted-random picks among eligible candidates; higher = more uniform among near-ties.
   */
  readonly decisionRandomnessWeight: number;
};
