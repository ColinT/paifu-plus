import { registerMatchRuleset } from '../register-match-ruleset.js';
import { createLadderYonmaRegisteredMatchRuleset } from './create-ladder-yonma-registered-match-ruleset.js';
import { getEndKyokuMatchContinuationForTonpu } from './get-end-kyoku-match-continuation-for-tonpu-and-hanchan.js';

export const tonpuRulesetWireId = 'tonpu' as const;

const TONPU_CPU_MOVE_DELAY_MILLISECONDS = 600;

/**
 * East-round tonpu (riichi dead wall, situation yaku, ura dora, furiten, standard scoring).
 * East 1–4 always plays (`kyoku.round` 0–3). If nobody has 30k, South 1–4 sudden death (`round` 4–7);
 * 30k during South ends immediately; South 4 is final (no West). Remaining riichi sticks at match
 * end go to first place (tie: East, then South, West, North).
 */
export const tonpuGameRuleset = createLadderYonmaRegisteredMatchRuleset({
  id: tonpuRulesetWireId,
  displayName: 'Tonpu (East)',
  cpuMoveDelayMilliseconds: TONPU_CPU_MOVE_DELAY_MILLISECONDS,
  getEndKyokuMatchContinuation: getEndKyokuMatchContinuationForTonpu,
});

registerMatchRuleset(tonpuGameRuleset);
