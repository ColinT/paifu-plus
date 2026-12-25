import type { MatchRuleset } from '@paifu/riichi-core';
import { DrawDiscardMatchLength } from './draw-discard-match-length.js';
import { drawDiscardMatchEngine } from './draw-discard-match-engine.js';
import type { DrawDiscardRuleset } from './draw-discard-ruleset.js';

export function isDrawDiscardRuleset(ruleset: MatchRuleset): ruleset is DrawDiscardRuleset {
  return (
    ruleset.matchEngine === drawDiscardMatchEngine &&
    'matchLength' in ruleset &&
    'chiitoitsuMode' in ruleset &&
    'agariYakuDefinitions' in ruleset
  );
}

export function getDrawDiscardMatchLengthForRuleset(ruleset: MatchRuleset): DrawDiscardMatchLength {
  if (isDrawDiscardRuleset(ruleset)) {
    return ruleset.matchLength;
  }
  return DrawDiscardMatchLength.OneKyoku;
}
