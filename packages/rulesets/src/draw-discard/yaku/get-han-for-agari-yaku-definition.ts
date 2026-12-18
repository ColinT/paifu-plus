import type { AgariYakuContext } from './agari-yaku-context.js';
import type { AgariYakuDefinition } from './agari-yaku-definition.js';

/** Open meld (副露) kuisagari — ankan does not count; {@link PlayerState.isMenzen} is the source of truth. */
function isOpenHandForAgariYakuHan(context: AgariYakuContext): boolean {
  return !context.player.isMenzen;
}

export function getHanForAgariYakuDefinition(
  definition: AgariYakuDefinition,
  context: AgariYakuContext,
): number {
  return isOpenHandForAgariYakuHan(context) ? definition.openHan : definition.closedHan;
}
