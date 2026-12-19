import { MeldKind } from '@paifu/game-protocol';
import type { PlayerOpenMeld } from '@paifu/riichi-core';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const KANS_REQUIRED_FOR_SANKANTSU = 3;

function getKanCountForPlayerMelds(melds: readonly PlayerOpenMeld[]): number {
  let kanCount = 0;
  for (const meld of melds) {
    if (
      meld.kind === MeldKind.Ankan ||
      meld.kind === MeldKind.Daiminkan ||
      meld.kind === MeldKind.Kakan
    ) {
      kanCount += 1;
    }
  }
  return kanCount;
}

export function isSankantsuYaku(
  _interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  return getKanCountForPlayerMelds(context.player.melds) === KANS_REQUIRED_FOR_SANKANTSU;
}
