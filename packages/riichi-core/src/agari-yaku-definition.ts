import type { Yaku } from '@paifu/game-protocol';
import type { MatchRuleset } from './match-ruleset.js';

export type AgariYakuDefinition = {
  readonly yaku: Yaku;
  readonly checker: (interpretation: object, ruleset: MatchRuleset, context: object) => boolean;
  readonly closedHan: number;
  readonly openHan: number;
};
