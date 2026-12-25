import { registerMatchRuleset } from '../register-match-ruleset.js';
import { createLadderYonmaRegisteredMatchRuleset } from './create-ladder-yonma-registered-match-ruleset.js';
import { getEndKyokuMatchContinuationForKyoku } from './get-end-kyoku-match-continuation-for-kyoku.js';

export const kyokuRulesetWireId = 'kyoku' as const;

const KYOKU_CPU_MOVE_DELAY_MILLISECONDS = 2_000;

/** One-kyoku riichi: chi, pon, and table-scored tsumo / ron wins. */
export const kyokuGameRuleset = createLadderYonmaRegisteredMatchRuleset({
  id: kyokuRulesetWireId,
  displayName: 'Kyoku (one hand)',
  cpuMoveDelayMilliseconds: KYOKU_CPU_MOVE_DELAY_MILLISECONDS,
  getEndKyokuMatchContinuation: getEndKyokuMatchContinuationForKyoku,
});

registerMatchRuleset(kyokuGameRuleset);
