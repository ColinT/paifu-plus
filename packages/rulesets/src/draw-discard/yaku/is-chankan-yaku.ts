import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariWinSituation } from '../agari/agari-win-situation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

/** 槍槓 */
export function isChankanYaku(
  _interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  return !context.isTsumo && context.winSituation === AgariWinSituation.Chankan;
}
