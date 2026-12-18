import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariYakuCheckerAnyKind } from './agari-yaku-checker.js';

export const checkClosedTsumoYaku: AgariYakuCheckerAnyKind = (
  context,
  interpretation,
): HandEndYakuLine | null => {
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return null;
  }
  if (!context.isTsumo || context.player.melds.length > 0) {
    return null;
  }
  return { yaku: Yaku.ClosedTsumo, han: 1 };
};
