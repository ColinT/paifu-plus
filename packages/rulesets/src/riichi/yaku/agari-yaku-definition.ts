import type { AgariYakuDefinition } from '@paifu/riichi-core';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { AgariYakuContext } from './agari-yaku-context.js';

export type TypedAgariYakuDefinition = {
  readonly yaku: AgariYakuDefinition['yaku'];
  readonly checker: (
    interpretation: AgariInterpretation,
    ruleset: MatchRuleset,
    context: AgariYakuContext,
  ) => boolean;
  readonly closedHan: number;
  readonly openHan: number;
};

export type { AgariYakuDefinition };
