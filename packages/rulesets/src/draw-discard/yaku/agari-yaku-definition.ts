import type { Yaku } from '@paifu/game-protocol';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export type AgariYakuCheckerParams = {
  readonly context: AgariYakuContext;
  readonly interpretation: AgariInterpretation;
};

export type AgariYakuDefinition = {
  readonly yaku: Yaku;
  readonly checker: (params: AgariYakuCheckerParams) => boolean;
  readonly closedHan: number;
  readonly openHan: number;
};
