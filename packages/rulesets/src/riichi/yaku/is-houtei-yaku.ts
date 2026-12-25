import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariWinSituation } from '../agari/agari-win-situation.js';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { AgariYakuContext } from './agari-yaku-context.js';

/** 河底撈魚 */
export function isHouteiYaku(
  _interpretation: AgariInterpretation,
  _ruleset: MatchRuleset,
  context: AgariYakuContext,
): boolean {
  return !context.isTsumo && context.winSituation === AgariWinSituation.Houtei;
}
