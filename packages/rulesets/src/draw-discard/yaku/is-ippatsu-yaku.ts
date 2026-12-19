import { isPlayerInRiichi } from '@paifu/riichi-core';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isIppatsuYaku(
  _interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  return isPlayerInRiichi(context.player.riichiDeclaration) && context.isIppatsuLive;
}
