/** Ruleset catalog (data-driven config will live here). */

export { LadderRulesetLegacyId, RulesetId, type RulesetIdValue } from './ruleset-id.js';
export { rulesetRegistry } from './registry.js';
export { ladderRulesetPolicy, LadderRulesetPolicy } from './ladder/ladder-ruleset-policy.js';

export interface RulesetMeta {
  id: string;
  displayName: string;
}

import { rulesetRegistry as registry } from './registry.js';

export const RULESETS: RulesetMeta[] = registry.list();
