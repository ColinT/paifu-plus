import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isRiichiYaku(
  _interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  return context.player.isRiichi && !context.player.isOpenRiichi;
}
