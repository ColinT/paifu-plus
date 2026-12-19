import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { getAgariInterpretations } from './get-agari-interpretations.js';

export function isStandardAgari(ruleset: DrawDiscardRuleset, context: AgariYakuContext): boolean {
  return getAgariInterpretations(ruleset, context).length > 0;
}
