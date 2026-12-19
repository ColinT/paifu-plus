import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { getKanCountForPlayerMelds } from '../agari/get-kan-count-for-player-melds.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const KANS_REQUIRED_FOR_SANKANTSU = 3;

export function isSankantsuYaku(
  _interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  return getKanCountForPlayerMelds(context.player.melds) === KANS_REQUIRED_FOR_SANKANTSU;
}
