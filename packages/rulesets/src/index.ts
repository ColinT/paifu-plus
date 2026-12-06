/** Ruleset presets (built-in + future player-owned) and game-mode option shapes. */

export { FourPlayerEastGameModeId, fourPlayerEastRuleset } from './game-modes/four-player-east.js';
export type { FourPlayerEastPickableOptions } from './game-modes/four-player-east.js';
export { RulesetId, defaultRulesetPresetId, type RulesetIdValue } from './ruleset-id.js';
export {
  rulesetRegistry,
  type RulesetCatalog,
  type RulesetPreset,
  type RulesetPresetOrigin,
} from './registry.js';
export { ladderPresetDisplayName, ladderRuleset } from './rulesets/ladder.js';
export { ladderYakuScoring } from './ladder/ladder-yaku-scoring.js';
export { ladderScoringOptions } from './ladder/ladder-scoring-options.js';
export { DoraScheme, type DoraSchemeId } from './riichi/dora-scheme.js';
export { standardRiichiMeldRules } from './riichi/standard-meld-rules.js';
export { standardRiichiScoringShape } from './riichi/standard-riichi-scoring-shape.js';
export { ladderWinScoring, ladderLimitBase } from './ladder/ladder-win-scoring.js';
export type { OpenRiichiDealInYakumanRule } from './ladder/ladder-yaku-detectors.js';

import { rulesetRegistry } from './registry.js';
import type { RulesetPresetOrigin } from './registry.js';

export interface RulesetMeta {
  id: string;
  displayName: string;
  gameModeId: string;
  origin: RulesetPresetOrigin;
}

export const RULESETS: RulesetMeta[] = rulesetRegistry.listBuiltInPresets().map((preset) => ({
  id: preset.id,
  displayName: preset.displayName,
  gameModeId: preset.gameModeId,
  origin: preset.origin,
}));
