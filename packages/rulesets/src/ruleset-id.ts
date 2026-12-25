import { gameRulesetRegistrations } from './game-ruleset-registrations.js';

type RulesetIdMap = {
  [
    Registration in (typeof gameRulesetRegistrations)[number] as Registration['registryMember']
  ]: Registration['id'];
};

function getRulesetIdMap(): RulesetIdMap {
  const map = {} as Record<string, string>;
  for (const registration of gameRulesetRegistrations) {
    map[registration.registryMember] = registration.id;
  }
  return map as RulesetIdMap;
}

/** Wire ids for registered presets; keys match each module's `registryMember`. */
export const RulesetId = getRulesetIdMap();
