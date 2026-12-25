import type { MatchRuleset } from '@paifu/riichi-core';
import { isAllOccupiedAndReady, type LobbySeatSnapshot } from './lobby-ruleset.js';
import type { RulesetRegistryMember } from './ruleset-registry-member.js';

export type GameRulesetRegistration = {
  readonly id: string;
  readonly displayName: string;
  readonly seatCount: number;
  readonly matchRuleset: MatchRuleset;
  isReadyToStart(seats: readonly LobbySeatSnapshot[]): boolean;
};

export type RegisteredGameRuleset = GameRulesetRegistration & {
  readonly registryMember: RulesetRegistryMember;
};

export function createGameRulesetRegistration(options: {
  readonly registryMember: RulesetRegistryMember;
  readonly displayName: string;
  readonly matchRuleset: MatchRuleset;
}): RegisteredGameRuleset {
  const seatCount = options.matchRuleset.seatCount;
  return {
    registryMember: options.registryMember,
    id: options.matchRuleset.id,
    displayName: options.displayName,
    seatCount,
    matchRuleset: options.matchRuleset,
    isReadyToStart(seats: readonly LobbySeatSnapshot[]) {
      if (seats.length !== seatCount) return false;
      return isAllOccupiedAndReady(seats);
    },
  };
}
