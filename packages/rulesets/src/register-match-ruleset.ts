import type { RegisteredMatchRuleset } from './registered-match-ruleset.js';
import { getRulesetService } from './ruleset-service.js';

export function registerMatchRuleset(ruleset: RegisteredMatchRuleset): void {
  getRulesetService().register(ruleset);
}
