import { drawDiscardDemoRulesetWireId } from './draw-discard/draw-discard-ruleset.js';
import { drawDiscardHanchanYonmaRulesetWireId } from './draw-discard/draw-discard-hanchan-yonma-ruleset.js';
import { drawDiscardTonpuEastRulesetWireId } from './draw-discard/draw-discard-tonpu-ruleset.js';
import { narrowKanTestDrawDiscardRulesetWireId } from './draw-discard/narrow-kan-test-ruleset.js';

export type DrawDiscardDemoRulesetWireId = typeof drawDiscardDemoRulesetWireId;
export type DrawDiscardTonpuEastRulesetWireId = typeof drawDiscardTonpuEastRulesetWireId;
export type DrawDiscardHanchanYonmaRulesetWireId = typeof drawDiscardHanchanYonmaRulesetWireId;
export type NarrowKanTestDrawDiscardRulesetWireId = typeof narrowKanTestDrawDiscardRulesetWireId;

/** Registered ruleset wire ids keyed by {@link RulesetRegistryMember}. */
export type RulesetIdMap = {
  readonly DrawDiscardDemo: DrawDiscardDemoRulesetWireId;
  readonly DrawDiscardTonpuEast: DrawDiscardTonpuEastRulesetWireId;
  readonly DrawDiscardHanchanYonma: DrawDiscardHanchanYonmaRulesetWireId;
  readonly NarrowKanTestDemo: NarrowKanTestDrawDiscardRulesetWireId;
};
