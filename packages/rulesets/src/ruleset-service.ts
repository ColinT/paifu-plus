import type { Meld } from '@paifu/game-protocol';
import { OpenCallTilePlacementMode } from '@paifu/riichi-core';
import type { RegisteredMatchRuleset } from './registered-match-ruleset.js';

export class RulesetService {
  private readonly byWireId = new Map<string, RegisteredMatchRuleset>();

  private constructor() {}

  private static singleton: RulesetService | undefined;

  static getInstance(): RulesetService {
    if (RulesetService.singleton === undefined) {
      RulesetService.singleton = new RulesetService();
    }
    return RulesetService.singleton;
  }

  register(ruleset: RegisteredMatchRuleset): void {
    if (this.byWireId.has(ruleset.id)) {
      throw new Error(`Ruleset id "${ruleset.id}" is already registered`);
    }
    this.byWireId.set(ruleset.id, ruleset);
  }

  getRuleset(wireId: string): RegisteredMatchRuleset | undefined {
    return this.byWireId.get(wireId);
  }

  getAllRulesets(): readonly RegisteredMatchRuleset[] {
    return [...this.byWireId.values()];
  }
}

export function getRulesetService(): RulesetService {
  return RulesetService.getInstance();
}

export function getRulesetDisplayNameForRulesetId(rulesetId: string): string {
  const ruleset = getRulesetService().getRuleset(rulesetId);
  if (ruleset === undefined) {
    return 'Unknown ruleset';
  }
  return ruleset.displayName;
}

export function getNormalHandSizeForRulesetId(rulesetId: string): number {
  const ruleset = getRulesetService().getRuleset(rulesetId);
  if (ruleset === undefined) {
    throw new Error(`Unknown ruleset id "${rulesetId}"`);
  }
  return ruleset.normalHandSize;
}

export function getSeatCountForRulesetId(rulesetId: string): number {
  const ruleset = getRulesetService().getRuleset(rulesetId);
  if (ruleset === undefined) {
    throw new Error(`Unknown ruleset id "${rulesetId}"`);
  }
  return ruleset.seatCount;
}

export function getCompleteHandSizeForRulesetId(rulesetId: string, melds: readonly Meld[]): number {
  const ruleset = getRulesetService().getRuleset(rulesetId);
  if (ruleset === undefined) {
    throw new Error(`Unknown ruleset id "${rulesetId}"`);
  }
  return ruleset.getCompleteHandSizeForMelds(melds);
}

export function getOpenCallTilePlacementModeForRulesetId(
  rulesetId: string,
): OpenCallTilePlacementMode {
  const ruleset = getRulesetService().getRuleset(rulesetId);
  if (ruleset === undefined) {
    throw new Error(`Unknown ruleset id "${rulesetId}"`);
  }
  return ruleset.openCallPolicy?.tilePlacementMode ?? OpenCallTilePlacementMode.Unrotated;
}
