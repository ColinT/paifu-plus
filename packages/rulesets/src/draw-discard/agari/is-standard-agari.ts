import type { AgariYakuContext } from './agari-yaku-context.js';
import { getAgariInterpretations } from './get-agari-interpretations.js';

export function isStandardAgari(context: AgariYakuContext): boolean {
  return getAgariInterpretations(context).length > 0;
}
