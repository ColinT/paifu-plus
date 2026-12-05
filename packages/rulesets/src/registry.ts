import type { RiichiRuleset } from '@paifu/riichi-core';
import { FourPlayerEastGameModeId } from './game-modes/four-player-east.js';
import { ladderPresetDisplayName, ladderRuleset } from './rulesets/ladder.js';

export interface RulesetPreset {
  readonly id: string;
  readonly displayName: string;
  readonly gameModeId: string;
  readonly ruleset: RiichiRuleset;
}

const LADDER_PRESET: RulesetPreset = {
  id: ladderRuleset.id,
  displayName: ladderPresetDisplayName,
  gameModeId: FourPlayerEastGameModeId,
  ruleset: ladderRuleset,
};

const BY_ID: Record<string, RiichiRuleset> = {
  [ladderRuleset.id]: ladderRuleset,
};

export interface RulesetCatalog {
  get(rulesetId: string): RiichiRuleset | null;
  list(): RulesetPreset[];
}

export const rulesetRegistry: RulesetCatalog = {
  get(rulesetId: string): RiichiRuleset | null {
    return BY_ID[rulesetId] ?? null;
  },
  list() {
    return [LADDER_PRESET];
  },
};
