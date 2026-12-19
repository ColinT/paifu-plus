import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariWinSituation } from '../agari/agari-win-situation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

/** 嶺上開花 */
export function isRinshanYaku(
  _interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  return context.isTsumo && context.winSituation === AgariWinSituation.Rinshan;
}
