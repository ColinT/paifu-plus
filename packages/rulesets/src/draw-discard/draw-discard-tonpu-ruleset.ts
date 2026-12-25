import { registerMatchRuleset } from '../register-match-ruleset.js';
import { createLadderYonmaRegisteredMatchRuleset } from './create-ladder-yonma-registered-match-ruleset.js';
import { getEndKyokuMatchContinuationForTonpuEast } from './get-end-kyoku-match-continuation-from-tonpu-progress.js';

export const drawDiscardTonpuEastRulesetWireId = 'draw-discard-tonpu-east' as const;

const DRAW_DISCARD_TONPU_CPU_MOVE_DELAY_MILLISECONDS = 600;

/**
 * East-round tonpu on the ladder draw/discard stack (riichi dead wall, situation yaku, ura dora,
 * furiten, standard scoring). East 1–4 always plays (`kyoku.round` 0–3). If nobody has 30k,
 * South 1–4 sudden death (`round` 4–7); 30k during South ends immediately; South 4 is final (no
 * West). Remaining riichi sticks at match end go to first place (tie: East, then South, West, North).
 */
export const drawDiscardTonpuEastGameRuleset = createLadderYonmaRegisteredMatchRuleset({
  id: drawDiscardTonpuEastRulesetWireId,
  displayName: 'Draw/discard tonpu (East only)',
  cpuMoveDelayMilliseconds: DRAW_DISCARD_TONPU_CPU_MOVE_DELAY_MILLISECONDS,
  getEndKyokuMatchContinuation: getEndKyokuMatchContinuationForTonpuEast,
});

/** @deprecated Use {@link drawDiscardTonpuEastGameRuleset}. */
export const drawDiscardTonpuEastRuleset = drawDiscardTonpuEastGameRuleset;

/** @deprecated Use {@link drawDiscardTonpuEastGameRuleset.displayName}. */
export const drawDiscardTonpuEastDisplayName = drawDiscardTonpuEastGameRuleset.displayName;

registerMatchRuleset(drawDiscardTonpuEastGameRuleset);
