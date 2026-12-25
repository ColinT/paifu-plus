import { isPlayerInRiichi } from '@paifu/riichi-core';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isIppatsuYaku(
  _interpretation: AgariInterpretation,
  _ruleset: MatchRuleset,
  context: AgariYakuContext,
): boolean {
  return isPlayerInRiichi(context.player.riichiDeclaration) && context.isIppatsuLive;
}
