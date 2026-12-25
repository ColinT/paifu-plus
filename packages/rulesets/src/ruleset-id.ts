import { gameRulesetRegistrations } from './game-ruleset-registrations.js';
import { drawDiscardDemoRulesetWireId } from './draw-discard/draw-discard-ruleset.js';
import { drawDiscardHanchanYonmaRulesetWireId } from './draw-discard/draw-discard-hanchan-yonma-ruleset.js';
import { drawDiscardTonpuEastRulesetWireId } from './draw-discard/draw-discard-tonpu-ruleset.js';
import { narrowKanTestDrawDiscardRulesetWireId } from './draw-discard/narrow-kan-test-ruleset.js';
import { RulesetRegistryMember } from './ruleset-registry-member.js';
import type { RulesetIdMap } from './ruleset-id-map.js';

export type { RulesetIdMap } from './ruleset-id-map.js';
export {
  type DrawDiscardDemoRulesetWireId,
  type DrawDiscardHanchanYonmaRulesetWireId,
  type DrawDiscardTonpuEastRulesetWireId,
  type NarrowKanTestDrawDiscardRulesetWireId,
} from './ruleset-id-map.js';

const RULESET_ID: RulesetIdMap = {
  DrawDiscardDemo: drawDiscardDemoRulesetWireId,
  DrawDiscardTonpuEast: drawDiscardTonpuEastRulesetWireId,
  DrawDiscardHanchanYonma: drawDiscardHanchanYonmaRulesetWireId,
  NarrowKanTestDemo: narrowKanTestDrawDiscardRulesetWireId,
};

function validateRegistrationWireIdsMatchRulesetId(): void {
  for (const registration of gameRulesetRegistrations) {
    switch (registration.registryMember) {
      case RulesetRegistryMember.DrawDiscardDemo:
        if (registration.id !== RULESET_ID.DrawDiscardDemo) {
          throw new Error('DrawDiscardDemo registration wire id does not match RulesetId');
        }
        break;
      case RulesetRegistryMember.DrawDiscardTonpuEast:
        if (registration.id !== RULESET_ID.DrawDiscardTonpuEast) {
          throw new Error('DrawDiscardTonpuEast registration wire id does not match RulesetId');
        }
        break;
      case RulesetRegistryMember.DrawDiscardHanchanYonma:
        if (registration.id !== RULESET_ID.DrawDiscardHanchanYonma) {
          throw new Error('DrawDiscardHanchanYonma registration wire id does not match RulesetId');
        }
        break;
      case RulesetRegistryMember.NarrowKanTestDemo:
        if (registration.id !== RULESET_ID.NarrowKanTestDemo) {
          throw new Error('NarrowKanTestDemo registration wire id does not match RulesetId');
        }
        break;
    }
  }
}

validateRegistrationWireIdsMatchRulesetId();

/** Wire ids for registered presets; keys match each module's `registryMember`. */
export const RulesetId: RulesetIdMap = RULESET_ID;
