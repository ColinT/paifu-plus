import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariYakuCheckerParams } from './agari-yaku-definition.js';

export function checkClosedTsumoYaku(params: AgariYakuCheckerParams): boolean {
  const { context, interpretation } = params;
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  if (!context.isTsumo || context.player.melds.length > 0) {
    return false;
  }
  return true;
}
