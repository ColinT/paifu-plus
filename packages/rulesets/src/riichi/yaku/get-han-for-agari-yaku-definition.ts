import { isPlayerMenzen } from '@paifu/riichi-core';
import type { AgariYakuContext } from './agari-yaku-context.js';
import type { AgariYakuDefinition } from './agari-yaku-definition.js';

/** Open meld (副露) kuisagari — ankan does not count; {@link isPlayerMenzen} is the source of truth. */
function isOpenHandForAgariYakuHan(context: AgariYakuContext): boolean {
  return !isPlayerMenzen(context.player);
}

export function getHanForAgariYakuDefinition(
  definition: AgariYakuDefinition,
  context: AgariYakuContext,
): number {
  return isOpenHandForAgariYakuHan(context) ? definition.openHan : definition.closedHan;
}
