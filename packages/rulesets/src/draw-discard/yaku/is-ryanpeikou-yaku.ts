import { getSequencesInterpretations } from '../agari/get-sequences-interpretations.js';
import { getPairs } from '../agari/get-pairs.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import { HandTileExposure, type HandTile } from '../agari/hand-tile.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isRyanpeikouYaku(
  handTiles: readonly HandTile[],
  ruleset: DrawDiscardRuleset,
  _context?: AgariYakuContext,
): boolean {
  const isMenzen = handTiles.every((handTile) => handTile.exposure !== HandTileExposure.Open);
  const isSevenPairs = getPairs(handTiles).length === 7;
  const sequenceInterpretations = getSequencesInterpretations(
    handTiles,
    ruleset.chiSequences,
    ruleset,
  );
  const isFourSequences = sequenceInterpretations.some(
    (interpretation) => interpretation.length === 4,
  );
  return isMenzen && isSevenPairs && isFourSequences;
}
