import type { RiichiRulesetPolicy, RulesetRegistry } from '@paifu/riichi-core';
import { RulesetId } from './ruleset-id.js';
import { ladderRulesetPolicy } from './ladder/ladder-ruleset-policy.js';

const BY_ID: Record<string, RiichiRulesetPolicy> = {
  [RulesetId.Ladder]: ladderRulesetPolicy,
};

export const rulesetRegistry: RulesetRegistry = {
  get(rulesetId: string): RiichiRulesetPolicy | null {
    return BY_ID[rulesetId] ?? null;
  },
  list() {
    return [{ id: RulesetId.Ladder, displayName: ladderRulesetPolicy.displayName }];
  },
};
