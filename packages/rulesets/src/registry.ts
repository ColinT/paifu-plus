import type { Meld } from '@paifu/game-protocol';
import { OpenCallTilePlacementMode } from '@paifu/riichi-core';
import { gameRulesetRegistrations } from './game-ruleset-registrations.js';
import type { GameRulesetRegistration } from './game-ruleset-registration.js';

export type { GameRulesetRegistration } from './game-ruleset-registration.js';

const REGISTRY: Record<string, GameRulesetRegistration> = Object.fromEntries(
  gameRulesetRegistrations.map((registration) => [registration.id, registration]),
);

export const rulesetRegistry = {
  get(id: string): GameRulesetRegistration | undefined {
    return REGISTRY[id];
  },
  getRulesets(): readonly GameRulesetRegistration[] {
    return gameRulesetRegistrations;
  },
};

/** Lobby / room label for a registered ruleset id (never returns the wire id). */
export function getRulesetDisplayNameForRulesetId(rulesetId: string): string {
  const registration = rulesetRegistry.get(rulesetId);
  if (registration === undefined) {
    return 'Unknown ruleset';
  }
  return registration.displayName;
}

export function getNormalHandSizeForRulesetId(rulesetId: string): number {
  const registration = rulesetRegistry.get(rulesetId);
  if (registration === undefined) {
    throw new Error(`Unknown ruleset id "${rulesetId}"`);
  }
  return registration.matchRuleset.normalHandSize;
}

export function getSeatCountForRulesetId(rulesetId: string): number {
  const registration = rulesetRegistry.get(rulesetId);
  if (registration === undefined) {
    throw new Error(`Unknown ruleset id "${rulesetId}"`);
  }
  return registration.seatCount;
}

/**
 * Complete (pre-win, concealed + melded) tile count for a hand holding `melds`, per this
 * ruleset's {@link MatchRuleset.getCompleteHandSizeForMelds} — not just {@link normalHandSize}
 * plus a hardcoded kan count, since which meld kinds grow a hand (and by how much) varies by
 * ruleset (e.g. Chinese flowers, sanma kita).
 */
export function getCompleteHandSizeForRulesetId(rulesetId: string, melds: readonly Meld[]): number {
  const registration = rulesetRegistry.get(rulesetId);
  if (registration === undefined) {
    throw new Error(`Unknown ruleset id "${rulesetId}"`);
  }
  return registration.matchRuleset.getCompleteHandSizeForMelds(melds);
}

/**
 * How this ruleset's open-call melds rotate and position their called tile (see
 * `@paifu/riichi-core`). Rulesets with no open-call policy never produce open melds, so
 * {@link OpenCallTilePlacementMode.Unrotated} is returned as an inconsequential default.
 */
export function getOpenCallTilePlacementModeForRulesetId(
  rulesetId: string,
): OpenCallTilePlacementMode {
  const registration = rulesetRegistry.get(rulesetId);
  if (registration === undefined) {
    throw new Error(`Unknown ruleset id "${rulesetId}"`);
  }
  return (
    registration.matchRuleset.openCallPolicy?.tilePlacementMode ??
    OpenCallTilePlacementMode.Unrotated
  );
}
