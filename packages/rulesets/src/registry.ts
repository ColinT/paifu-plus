import { lobbyFourRuleset } from './lobby-four-ruleset.js';
import type { LobbyRuleset } from './lobby-ruleset.js';
import { RulesetId } from './ruleset-id.js';

const RULESETS: Record<string, LobbyRuleset> = {
  [RulesetId.LobbyFour]: lobbyFourRuleset,
};

export const rulesetRegistry = {
  get(id: string): LobbyRuleset | undefined {
    return RULESETS[id];
  },
  getRulesets(): readonly LobbyRuleset[] {
    return Object.values(RULESETS);
  },
};
