import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariYakuCheckerAnyKind } from './agari-yaku-checker.js';

export const checkClosedTsumoYaku: AgariYakuCheckerAnyKind = (context, interpretation): boolean => {
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  if (!context.isTsumo || context.player.melds.length > 0) {
    return false;
  }
  return true;
};
