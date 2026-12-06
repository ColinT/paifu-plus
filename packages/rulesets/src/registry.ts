import type { RiichiRuleset } from '@paifu/riichi-core';
import { FourPlayerEastGameModeId } from './game-modes/four-player-east.js';
import { defaultRulesetPresetId } from './ruleset-id.js';
import { ladderPresetDisplayName, ladderRuleset } from './rulesets/ladder.js';

/** Built-in presets ship with the app; player presets will use the same shape with `origin: 'player'`. */
export type RulesetPresetOrigin = 'built-in' | 'player';

export interface RulesetPreset {
  readonly id: string;
  readonly displayName: string;
  readonly gameModeId: string;
  readonly origin: RulesetPresetOrigin;
  readonly ruleset: RiichiRuleset;
}

const LADDER_DEFAULT_PRESET: RulesetPreset = {
  id: ladderRuleset.id,
  displayName: ladderPresetDisplayName,
  gameModeId: FourPlayerEastGameModeId,
  origin: 'built-in',
  ruleset: ladderRuleset,
};

/** Built-in presets resolved by id on the server today. */
const BUILT_IN_BY_ID: Record<string, RiichiRuleset> = {
  [ladderRuleset.id]: ladderRuleset,
};

export interface RulesetCatalog {
  get(rulesetId: string): RiichiRuleset | null;
  listBuiltInPresets(): RulesetPreset[];
  readonly defaultPresetId: string;
}

export const rulesetRegistry: RulesetCatalog = {
  defaultPresetId: defaultRulesetPresetId,

  get(rulesetId: string): RiichiRuleset | null {
    return BUILT_IN_BY_ID[rulesetId] ?? null;
    // Player-created presets: resolve from persistence by id, then validate against game mode options.
  },

  listBuiltInPresets() {
    return [LADDER_DEFAULT_PRESET];
  },
};
