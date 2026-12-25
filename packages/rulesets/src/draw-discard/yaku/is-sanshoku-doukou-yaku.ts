import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { StandardAgariInterpretation } from '../agari/agari-interpretation.js';
import { doesStandardInterpretationHaveTripletOfTileId } from '../agari/does-standard-interpretation-have-triplet-of-tile-id.js';
import {
  getCanonicalTileIdsForNumberedSuit,
  getNumberedSuitsInOrder,
} from '../agari/numbered-suit.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

function isSanshokuDoukouShapeOnStandardInterpretation(
  ruleset: DrawDiscardRuleset,
  interpretation: StandardAgariInterpretation,
): boolean {
  const suitsInOrder = getNumberedSuitsInOrder();
  for (let rankIndex = 0; rankIndex <= 8; rankIndex += 1) {
    let matchesAllSuits = true;
    for (const suit of suitsInOrder) {
      const suitSequence = getCanonicalTileIdsForNumberedSuit(suit);
      const tripletTileId = suitSequence[rankIndex];
      if (tripletTileId === undefined) {
        matchesAllSuits = false;
        break;
      }
      if (!doesStandardInterpretationHaveTripletOfTileId(interpretation, tripletTileId, ruleset)) {
        matchesAllSuits = false;
        break;
      }
    }
    if (matchesAllSuits) {
      return true;
    }
  }
  return false;
}

export function isSanshokuDoukouYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  return isSanshokuDoukouShapeOnStandardInterpretation(ruleset, interpretation);
}
