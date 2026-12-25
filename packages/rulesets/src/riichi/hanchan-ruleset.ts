import { registerMatchRuleset } from '../register-match-ruleset.js';
import { createLadderYonmaRegisteredMatchRuleset } from './create-ladder-yonma-registered-match-ruleset.js';
import { getEndKyokuMatchContinuationForHanchan } from './get-end-kyoku-match-continuation-for-tonpu-and-hanchan.js';

export const hanchanRulesetWireId = 'hanchan' as const;

const HANCHAN_CPU_MOVE_DELAY_MILLISECONDS = 600;

/**
 * East + South hanchan (riichi dead wall, situation yaku, ura dora, furiten, standard scoring).
 * East 1–4 then South 1–4 — no 30k early exit. Match ends after South 4; West is not dealt.
 * Remaining riichi sticks at match end go to first place (tie: East, then South, West, North).
 */
export const hanchanGameRuleset = createLadderYonmaRegisteredMatchRuleset({
  id: hanchanRulesetWireId,
  displayName: 'Hanchan (East + South)',
  cpuMoveDelayMilliseconds: HANCHAN_CPU_MOVE_DELAY_MILLISECONDS,
  getEndKyokuMatchContinuation: getEndKyokuMatchContinuationForHanchan,
});

registerMatchRuleset(hanchanGameRuleset);
