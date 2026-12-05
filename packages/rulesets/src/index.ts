/** Ruleset presets and game-mode option shapes. */

export { FourPlayerEastGameModeId, fourPlayerEastRuleset } from './game-modes/four-player-east.js';
export type { FourPlayerEastPickableOptions } from './game-modes/four-player-east.js';
export { RulesetId, type RulesetIdValue } from './ruleset-id.js';
export { rulesetRegistry, type RulesetCatalog, type RulesetPreset } from './registry.js';
export { ladderPresetDisplayName, ladderRuleset } from './rulesets/ladder.js';
export { ladderYakuScoring } from './ladder/ladder-yaku-scoring.js';

export interface RulesetMeta {
  id: string;
  displayName: string;
  gameModeId: string;
}

import { rulesetRegistry as registry } from './registry.js';

export const RULESETS: RulesetMeta[] = registry.list().map((preset) => ({
  id: preset.id,
  displayName: preset.displayName,
  gameModeId: preset.gameModeId,
}));
