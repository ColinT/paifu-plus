import type { MatchRuleset } from '@paifu/riichi-core';
import type { LobbySeatSnapshot } from './lobby-ruleset.js';

export type RegisteredMatchRuleset = MatchRuleset & {
  isReadyToStart(seats: readonly LobbySeatSnapshot[]): boolean;
};
