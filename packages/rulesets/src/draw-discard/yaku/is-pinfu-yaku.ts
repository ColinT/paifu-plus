import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariStandardWaitKind } from '../agari/agari-standard-wait-kind.js';
import { getStandardWaitKindForInterpretation } from '../agari/get-standard-wait-kind-for-interpretation.js';
import { isStandardPinfuShapeForInterpretation } from '../agari/is-standard-pinfu-shape-for-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isPinfuYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  if (!isStandardPinfuShapeForInterpretation(ruleset, interpretation, context)) {
    return false;
  }
  return (
    getStandardWaitKindForInterpretation(ruleset, interpretation, context.winningTileId) ===
    AgariStandardWaitKind.Ryanmen
  );
}
