import type { MatchRuleset } from '@paifu/riichi-core';
import { RulesetId } from '../ruleset-id.js';
import { DrawDiscardMatchLength } from './draw-discard-match-length.js';
import type { DrawDiscardRuleset } from './draw-discard-ruleset.js';

export function isDrawDiscardRuleset(ruleset: MatchRuleset): ruleset is DrawDiscardRuleset {
  switch (ruleset.id) {
    case RulesetId.DrawDiscardDemo:
    case RulesetId.DrawDiscardTonpuEast:
    case RulesetId.DrawDiscardHanchanYonma:
      return true;
    default:
      return false;
  }
}

export function getDrawDiscardMatchLengthForRuleset(ruleset: MatchRuleset): DrawDiscardMatchLength {
  if (isDrawDiscardRuleset(ruleset)) {
    return ruleset.matchLength;
  }
  return DrawDiscardMatchLength.OneKyoku;
}
