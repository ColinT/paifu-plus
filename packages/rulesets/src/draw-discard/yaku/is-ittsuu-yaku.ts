import type { MatchRuleset } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type {
  AgariInterpretation,
  StandardAgariInterpretation,
} from '../agari/agari-interpretation.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import { getNumberedSuitForCanonicalTileId } from '../agari/get-numbered-suit-for-canonical-tile-id.js';
import {
  getCanonicalTileIdsForNumberedSuit,
  getNumberedSuitsInOrder,
  type NumberedSuit,
} from '../agari/numbered-suit.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function getSequenceStartCanonicalTileIdsForSuitOnStandardInterpretation(
  ruleset: MatchRuleset,
  interpretation: StandardAgariInterpretation,
  suit: NumberedSuit,
): ReadonlySet<TileId> {
  const starts = new Set<TileId>();
  for (const group of [...interpretation.openMeldGroups, ...interpretation.concealedMeldGroups]) {
    if (group.kind !== AgariMeldGroupKind.Sequence) {
      continue;
    }
    const startTileId = group.tileIds[0];
    if (startTileId === undefined) {
      continue;
    }
    const canonicalStartTileId = ruleset.getAgariCanonicalTileId(startTileId);
    if (getNumberedSuitForCanonicalTileId(canonicalStartTileId) === suit) {
      starts.add(canonicalStartTileId);
    }
  }
  return starts;
}

function isIttsuuShapeOnStandardInterpretation(
  ruleset: DrawDiscardRuleset,
  interpretation: StandardAgariInterpretation,
): boolean {
  for (const suit of getNumberedSuitsInOrder()) {
    const suitSequence = getCanonicalTileIdsForNumberedSuit(suit);
    const starts = getSequenceStartCanonicalTileIdsForSuitOnStandardInterpretation(
      ruleset,
      interpretation,
      suit,
    );
    const lowStart = suitSequence[0];
    const midStart = suitSequence[3];
    const highStart = suitSequence[6];
    if (
      lowStart !== undefined &&
      midStart !== undefined &&
      highStart !== undefined &&
      starts.has(lowStart) &&
      starts.has(midStart) &&
      starts.has(highStart)
    ) {
      return true;
    }
  }
  return false;
}

export function isIttsuuYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  return isIttsuuShapeOnStandardInterpretation(ruleset, interpretation);
}
