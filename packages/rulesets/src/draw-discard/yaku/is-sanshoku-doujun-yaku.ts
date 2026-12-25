import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type {
  AgariInterpretation,
  StandardAgariInterpretation,
} from '../agari/agari-interpretation.js';
import {
  getCanonicalTileIdsForNumberedSuit,
  getNumberedSuitsInOrder,
} from '../agari/numbered-suit.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import { getSequenceStartCanonicalTileIdsForSuitOnStandardInterpretation } from './is-ittsuu-yaku.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

function isSanshokuDoujunShapeOnStandardInterpretation(
  ruleset: DrawDiscardRuleset,
  interpretation: StandardAgariInterpretation,
): boolean {
  const suitsInOrder = getNumberedSuitsInOrder();
  for (let rankIndex = 0; rankIndex <= 6; rankIndex += 1) {
    let matchesAllSuits = true;
    for (const suit of suitsInOrder) {
      const suitSequence = getCanonicalTileIdsForNumberedSuit(suit);
      const startTileId = suitSequence[rankIndex];
      if (startTileId === undefined) {
        matchesAllSuits = false;
        break;
      }
      if (
        !getSequenceStartCanonicalTileIdsForSuitOnStandardInterpretation(
          ruleset,
          interpretation,
          suit,
        ).has(startTileId)
      ) {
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

export function isSanshokuDoujunYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  return isSanshokuDoujunShapeOnStandardInterpretation(ruleset, interpretation);
}
