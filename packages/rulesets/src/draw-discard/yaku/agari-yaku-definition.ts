import type { Yaku } from '@paifu/game-protocol';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardAgariScoringPolicy } from '../draw-discard-agari-scoring-policy.js';

export type AgariYakuDefinition = {
  readonly yaku: Yaku;
  readonly checker: (
    interpretation: AgariInterpretation,
    agariScoring: DrawDiscardAgariScoringPolicy,
  ) => boolean;
  readonly closedHan: number;
  readonly openHan: number;
};
