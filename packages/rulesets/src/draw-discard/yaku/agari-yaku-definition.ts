import type { Yaku } from '@paifu/game-protocol';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';

export type AgariYakuDefinition = {
  readonly yaku: Yaku;
  readonly checker: (interpretation: AgariInterpretation) => boolean;
  readonly closedHan: number;
  readonly openHan: number;
};
