/**
 * Ordered list of every registered game ruleset. Adding a preset: create a `*-ruleset.ts` module
 * that exports `*GameRulesetRegistration`, then append one import and one array entry here.
 */
import { drawDiscardDemoGameRulesetRegistration } from './draw-discard/draw-discard-ruleset.js';
import { drawDiscardHanchanYonmaGameRulesetRegistration } from './draw-discard/draw-discard-hanchan-yonma-ruleset.js';
import { drawDiscardTonpuEastGameRulesetRegistration } from './draw-discard/draw-discard-tonpu-ruleset.js';
import { narrowKanTestGameRulesetRegistration } from './draw-discard/narrow-kan-test-ruleset.js';
import type { RegisteredGameRuleset } from './game-ruleset-registration.js';

export const gameRulesetRegistrations = [
  drawDiscardDemoGameRulesetRegistration,
  drawDiscardTonpuEastGameRulesetRegistration,
  drawDiscardHanchanYonmaGameRulesetRegistration,
  narrowKanTestGameRulesetRegistration,
] as const satisfies readonly RegisteredGameRuleset<string>[];
