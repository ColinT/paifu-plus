import type { TileId } from '@paifu/tiles';
import type { StandardAgariInterpretation } from './agari-interpretation.js';
import { getAgariCanonicalTileId } from './agari-canonical-tile-id.js';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';
import { doesStandardInterpretationHaveTripletOfTileId } from './does-standard-interpretation-have-triplet-of-tile-id.js';
import { getNumberedSuitForCanonicalTileId } from './get-numbered-suit-for-canonical-tile-id.js';
import {
  getCanonicalTileIdsForNumberedSuit,
  getNumberedSuitsInOrder,
  type NumberedSuit,
} from './numbered-suit.js';

function getSequenceStartCanonicalTileIdsForSuit(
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
    const canonicalStartTileId = getAgariCanonicalTileId(startTileId);
    if (getNumberedSuitForCanonicalTileId(canonicalStartTileId) === suit) {
      starts.add(canonicalStartTileId);
    }
  }
  return starts;
}

export function isStraightSequenceYakuForStandardInterpretation(
  interpretation: StandardAgariInterpretation,
): boolean {
  for (const suit of getNumberedSuitsInOrder()) {
    const suitSequence = getCanonicalTileIdsForNumberedSuit(suit);
    const starts = getSequenceStartCanonicalTileIdsForSuit(interpretation, suit);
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

export function isMixedTripleSequenceYakuForStandardInterpretation(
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
      if (!getSequenceStartCanonicalTileIdsForSuit(interpretation, suit).has(startTileId)) {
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

export function isTripleTripletsYakuForStandardInterpretation(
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
      if (!doesStandardInterpretationHaveTripletOfTileId(interpretation, tripletTileId)) {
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
