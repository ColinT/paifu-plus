import { getPairs } from '../agari/get-pairs.js';
import { HandTileExposure, type HandTile } from '../agari/hand-tile.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const AGARI_SEVEN_PAIRS_COUNT = 7;

export function isSevenPairsYaku(
  handTiles: readonly HandTile[],
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  if (!ruleset.chiitoitsuPolicy.isChiitoitsuYakuAllowedForMode(context.chiitoitsuMode)) {
    return false;
  }
  if (handTiles.some((handTile) => handTile.exposure === HandTileExposure.Open)) {
    return false;
  }
  return getPairs(handTiles).length === AGARI_SEVEN_PAIRS_COUNT;
}
