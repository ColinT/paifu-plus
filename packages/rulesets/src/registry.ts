import type { RiichiRulesetPolicy, RulesetRegistry } from '@paifu/riichi-core';
import { RulesetId } from './ruleset-id.js';
import { mahjongSoulStandardPolicy } from './mahjong-soul/mahjong-soul-standard-policy.js';

const BY_ID: Record<string, RiichiRulesetPolicy> = {
  [RulesetId.MahjongSoulStandard]: mahjongSoulStandardPolicy,
  [RulesetId.RiichiDefault]: mahjongSoulStandardPolicy,
};

export const rulesetRegistry: RulesetRegistry = {
  get(rulesetId: string): RiichiRulesetPolicy | null {
    return BY_ID[rulesetId] ?? null;
  },
  list() {
    return [
      { id: RulesetId.MahjongSoulStandard, displayName: mahjongSoulStandardPolicy.displayName },
      { id: RulesetId.RiichiDefault, displayName: 'Japanese riichi (default alias)' },
    ];
  },
};
