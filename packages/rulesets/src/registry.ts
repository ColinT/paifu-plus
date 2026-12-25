import type { Meld } from '@paifu/game-protocol';
import { OpenCallTilePlacementMode, type MatchRuleset } from '@paifu/riichi-core';
import {
  drawDiscardDemoDisplayName,
  drawDiscardDemoRuleset,
} from './draw-discard/draw-discard-ruleset.js';
import {
  drawDiscardHanchanYonmaDisplayName,
  drawDiscardHanchanYonmaRuleset,
} from './draw-discard/draw-discard-hanchan-yonma-ruleset.js';
import {
  drawDiscardTonpuEastDisplayName,
  drawDiscardTonpuEastRuleset,
} from './draw-discard/draw-discard-tonpu-ruleset.js';
import {
  narrowKanTestDrawDiscardDisplayName,
  narrowKanTestDrawDiscardRuleset,
} from './draw-discard/narrow-kan-test-ruleset.js';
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

const drawDiscardTonpuRegistration: GameRulesetRegistration = {
  id: RulesetId.DrawDiscardTonpuEast,
  displayName: drawDiscardTonpuEastDisplayName,
  seatCount: drawDiscardTonpuEastRuleset.seatCount,
  matchRuleset: drawDiscardTonpuEastRuleset,
  isReadyToStart(seats) {
    if (seats.length !== this.seatCount) return false;
    return isAllOccupiedAndReady(seats);
  },
};

const drawDiscardHanchanYonmaRegistration: GameRulesetRegistration = {
  id: RulesetId.DrawDiscardHanchanYonma,
  displayName: drawDiscardHanchanYonmaDisplayName,
  seatCount: drawDiscardHanchanYonmaRuleset.seatCount,
  matchRuleset: drawDiscardHanchanYonmaRuleset,
  isReadyToStart(seats) {
    if (seats.length !== this.seatCount) return false;
    return isAllOccupiedAndReady(seats);
  },
};

const narrowKanTestRegistration: GameRulesetRegistration = {
  id: RulesetId.NarrowKanTestDemo,
  displayName: narrowKanTestDrawDiscardDisplayName,
  seatCount: narrowKanTestDrawDiscardRuleset.seatCount,
  matchRuleset: narrowKanTestDrawDiscardRuleset,
  isReadyToStart(seats) {
    if (seats.length !== this.seatCount) return false;
    return isAllOccupiedAndReady(seats);
  },
};

const REGISTRY: Record<string, GameRulesetRegistration> = {
  [RulesetId.DrawDiscardDemo]: drawDiscardRegistration,
  [RulesetId.DrawDiscardTonpuEast]: drawDiscardTonpuRegistration,
  [RulesetId.DrawDiscardHanchanYonma]: drawDiscardHanchanYonmaRegistration,
  [RulesetId.NarrowKanTestDemo]: narrowKanTestRegistration,
};

export const rulesetRegistry = {
  get(id: string): GameRulesetRegistration | undefined {
    return REGISTRY[id];
  },
  getRulesets(): readonly GameRulesetRegistration[] {
    return Object.values(REGISTRY);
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
