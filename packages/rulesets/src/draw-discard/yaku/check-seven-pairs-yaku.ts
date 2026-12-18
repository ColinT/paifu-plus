import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariYakuCheckerParams } from './agari-yaku-definition.js';

const AGARI_SEVEN_PAIRS_COUNT = 7;

export function checkSevenPairsYaku(params: AgariYakuCheckerParams): boolean {
  const { context, interpretation } = params;
  if (interpretation.kind !== AgariInterpretationKind.SevenPairs) {
    return false;
  }
  if (context.player.melds.length > 0) {
    return false;
  }
  return interpretation.pairTileIds.length === AGARI_SEVEN_PAIRS_COUNT;
}
