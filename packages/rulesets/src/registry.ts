import type { MatchRuleset } from '@paifu/riichi-core';
import {
  drawDiscardDemoDisplayName,
  drawDiscardDemoRuleset,
} from './draw-discard/draw-discard-ruleset.js';
import { isAllOccupiedAndReady, type LobbySeatSnapshot } from './lobby-ruleset.js';
import { RulesetId } from './ruleset-id.js';

export type GameRulesetRegistration = {
  readonly id: string;
  readonly displayName: string;
  readonly seatCount: number;
  readonly matchRuleset: MatchRuleset;
  isReadyToStart(seats: readonly LobbySeatSnapshot[]): boolean;
};

const drawDiscardRegistration: GameRulesetRegistration = {
  id: RulesetId.DrawDiscardDemo,
  displayName: drawDiscardDemoDisplayName,
  seatCount: drawDiscardDemoRuleset.seatCount,
  matchRuleset: drawDiscardDemoRuleset,
  isReadyToStart(seats) {
    if (seats.length !== this.seatCount) return false;
    return isAllOccupiedAndReady(seats);
  },
};

const REGISTRY: Record<string, GameRulesetRegistration> = {
  [RulesetId.DrawDiscardDemo]: drawDiscardRegistration,
};

export const rulesetRegistry = {
  get(id: string): GameRulesetRegistration | undefined {
    return REGISTRY[id];
  },
  getRulesets(): readonly GameRulesetRegistration[] {
    return Object.values(REGISTRY);
  },
};

export function getMaxConcealedHandTilesForRulesetId(rulesetId: string): number {
  const registration = rulesetRegistry.get(rulesetId);
  if (registration === undefined) {
    throw new Error(`Unknown ruleset id "${rulesetId}"`);
  }
  return registration.matchRuleset.maxConcealedHandTiles;
}
