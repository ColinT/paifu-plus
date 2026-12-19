import type { Yaku } from '@paifu/game-protocol';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export type AgariYakuDefinition = {
  readonly yaku: Yaku;
  readonly checker: (
    interpretation: AgariInterpretation,
    ruleset: DrawDiscardRuleset,
    context: AgariYakuContext,
  ) => boolean;
  readonly closedHan: number;
  readonly openHan: number;
};
