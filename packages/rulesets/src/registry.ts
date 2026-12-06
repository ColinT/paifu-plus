import type { RiichiRuleset } from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from './draw-discard/draw-discard-ruleset.js';
import { RulesetId } from './ruleset-id.js';

const BUILT_IN_BY_ID: Record<string, RiichiRuleset> = {
  [RulesetId.DrawDiscardDemo]: drawDiscardDemoRuleset,
};

export const rulesetRegistry = {
  get(rulesetId: string): RiichiRuleset | null {
    return BUILT_IN_BY_ID[rulesetId] ?? null;
  },
  list(): readonly string[] {
    return Object.keys(BUILT_IN_BY_ID);
  },
};
