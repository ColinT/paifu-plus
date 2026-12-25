import { registerMatchRuleset } from '../register-match-ruleset.js';
import { createLadderYonmaRegisteredMatchRuleset } from './create-ladder-yonma-registered-match-ruleset.js';
import { getEndKyokuMatchContinuationForHanchanYonma } from './get-end-kyoku-match-continuation-from-tonpu-progress.js';

export const drawDiscardHanchanYonmaRulesetWireId = 'draw-discard-hanchan-yonma' as const;

const DRAW_DISCARD_HANCHAN_YONMA_CPU_MOVE_DELAY_MILLISECONDS = 600;

/**
 * Standard East + South hanchan on the ladder draw/discard stack (riichi dead wall, situation yaku,
 * ura dora, furiten, standard scoring). East 1–4 always plays, then South 1–4 always plays — no
 * 30k early exit after East 4 or during South. Match ends after South 4 (non-renchan advances to
 * West 1 only as the ended match round index); no West round is dealt. Remaining
 * riichi sticks at match end go to first place (tie: East, then South, West, North).
 */
export const drawDiscardHanchanYonmaGameRuleset = createLadderYonmaRegisteredMatchRuleset({
  id: drawDiscardHanchanYonmaRulesetWireId,
  displayName: 'Riichi hanchan (East + South, yonma)',
  cpuMoveDelayMilliseconds: DRAW_DISCARD_HANCHAN_YONMA_CPU_MOVE_DELAY_MILLISECONDS,
  getEndKyokuMatchContinuation: getEndKyokuMatchContinuationForHanchanYonma,
});

/** @deprecated Use {@link drawDiscardHanchanYonmaGameRuleset}. */
export const drawDiscardHanchanYonmaRuleset = drawDiscardHanchanYonmaGameRuleset;

/** @deprecated Use {@link drawDiscardHanchanYonmaGameRuleset.displayName}. */
export const drawDiscardHanchanYonmaDisplayName = drawDiscardHanchanYonmaGameRuleset.displayName;

registerMatchRuleset(drawDiscardHanchanYonmaGameRuleset);
