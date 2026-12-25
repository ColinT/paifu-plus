import { getRoundWindForRoundIndex } from '@paifu/game-protocol';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { doesStandardInterpretationHaveTripletOfTileId } from '../agari/does-standard-interpretation-have-triplet-of-tile-id.js';
import { getHonorTileIdForWind } from '../agari/get-honor-tile-id-for-wind.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isBakazeYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  const roundWind = getRoundWindForRoundIndex(context.round);
  return doesStandardInterpretationHaveTripletOfTileId(
    interpretation,
    getHonorTileIdForWind(roundWind),
    ruleset,
  );
}
