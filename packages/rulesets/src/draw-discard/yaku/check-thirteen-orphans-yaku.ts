import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { KOKUSHI_AGARI_TILE_IDS } from '../agari/agari-tile-sets.js';
import type { AgariYakuCheckerParams } from './agari-yaku-definition.js';

export function checkThirteenOrphansYaku(params: AgariYakuCheckerParams): boolean {
  const { context, interpretation } = params;
  if (interpretation.kind !== AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  if (context.player.melds.length > 0) {
    return false;
  }
  return interpretation.kokushiTileIds.length === KOKUSHI_AGARI_TILE_IDS.length;
}
