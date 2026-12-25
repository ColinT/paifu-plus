import { registerMatchRuleset } from '../register-match-ruleset.js';
import { createLadderYonmaRegisteredMatchRuleset } from './create-ladder-yonma-registered-match-ruleset.js';
import { getEndKyokuMatchContinuationForSingleKyoku } from './get-end-kyoku-match-continuation-for-single-kyoku.js';

export const drawDiscardDemoRulesetWireId = 'draw-discard-demo' as const;

const DRAW_DISCARD_DEMO_CPU_MOVE_DELAY_MILLISECONDS = 2_000;

/** One-kyoku draw/discard with chi, pon, and table-scored tsumo / ron wins. */
export const drawDiscardDemoGameRuleset = createLadderYonmaRegisteredMatchRuleset({
  id: drawDiscardDemoRulesetWireId,
  displayName: 'Draw/discard demo (one kyoku)',
  cpuMoveDelayMilliseconds: DRAW_DISCARD_DEMO_CPU_MOVE_DELAY_MILLISECONDS,
  getEndKyokuMatchContinuation: getEndKyokuMatchContinuationForSingleKyoku,
});

/** @deprecated Use {@link drawDiscardDemoGameRuleset}. */
export const drawDiscardDemoRuleset = drawDiscardDemoGameRuleset;

/** @deprecated Use {@link drawDiscardDemoGameRuleset.displayName}. */
export const drawDiscardDemoDisplayName = drawDiscardDemoGameRuleset.displayName;

registerMatchRuleset(drawDiscardDemoGameRuleset);
