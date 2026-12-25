import type { TileId } from '@paifu/tiles';
import type { ChiSequenceTriple } from '@paifu/riichi-core';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { HandTile } from './hand-tile.js';
import {
  getNumberedSuitsInOrder,
  isCanonicalTileIdInNumberedSuit,
  type NumberedSuit,
} from './numbered-suit.js';
import { getSuitedTiles } from './get-suited-tiles.js';

function getTileCounts(tileIds: readonly TileId[]): Map<TileId, number> {
  const counts = new Map<TileId, number>();
  for (const tileId of tileIds) {
    counts.set(tileId, (counts.get(tileId) ?? 0) + 1);
  }
  return counts;
}

function getTileCountsAfterRemovingSequenceTriple(
  counts: Map<TileId, number>,
  sequence: ChiSequenceTriple,
): Map<TileId, number> | null {
  const nextCounts = new Map(counts);
  for (const tileId of sequence) {
    const count = nextCounts.get(tileId) ?? 0;
    if (count === 0) {
      return null;
    }
    nextCounts.set(tileId, count - 1);
  }
  return nextCounts;
}

function isSequenceTripleEmpty(counts: Map<TileId, number>): boolean {
  for (const count of counts.values()) {
    if (count !== 0) {
      return false;
    }
  }
  return true;
}

/** Two identical suited tiles left — the winning-hand pair for this suit, not part of a chi. */
function isPairRemainderTileCounts(counts: Map<TileId, number>): boolean {
  let totalTileCount = 0;
  let pairTileId: TileId | null = null;
  for (const [tileId, count] of counts) {
    if (count === 0) {
      continue;
    }
    if (count !== 2) {
      return false;
    }
    if (pairTileId !== null) {
      return false;
    }
    pairTileId = tileId;
    totalTileCount += count;
  }
  return totalTileCount === 2 && pairTileId !== null;
}

function getSequenceTripleKey(sequence: ChiSequenceTriple): string {
  return sequence.join(',');
}

function getSequenceInterpretationsKey(sequences: readonly ChiSequenceTriple[]): string {
  return sequences.map((sequence) => getSequenceTripleKey(sequence)).join('|');
}

function getChiSequenceTriplesForNumberedSuit(
  chiSequences: readonly ChiSequenceTriple[],
  suit: NumberedSuit,
): readonly ChiSequenceTriple[] {
  return chiSequences.filter((sequence) => isCanonicalTileIdInNumberedSuit(sequence[0], suit));
}

export function getAllUniqueSequences(
  suitedTiles: readonly TileId[],
  chiSequences: readonly ChiSequenceTriple[],
): readonly ChiSequenceTriple[] {
  return getAllUniqueSequencesPresentInCounts(getTileCounts(suitedTiles), chiSequences);
}

function getAllUniqueSequencesPresentInCounts(
  counts: Map<TileId, number>,
  chiSequences: readonly ChiSequenceTriple[],
): readonly ChiSequenceTriple[] {
  const presentSequences: ChiSequenceTriple[] = [];
  const seenKeys = new Set<string>();
  for (const sequence of chiSequences) {
    if (getTileCountsAfterRemovingSequenceTriple(counts, sequence) === null) {
      continue;
    }
    const key = getSequenceTripleKey(sequence);
    if (seenKeys.has(key)) {
      continue;
    }
    seenKeys.add(key);
    presentSequences.push(sequence);
  }
  return presentSequences;
}

function getSequenceInterpretationsForSuitedTileCounts(
  suitedTileCounts: Map<TileId, number>,
  chiSequencesForSuit: readonly ChiSequenceTriple[],
): readonly (readonly ChiSequenceTriple[])[] {
  if (isSequenceTripleEmpty(suitedTileCounts)) {
    return [[]];
  }

  const presentSequences = getAllUniqueSequencesPresentInCounts(
    suitedTileCounts,
    chiSequencesForSuit,
  );
  if (presentSequences.length === 0) {
    if (isSequenceTripleEmpty(suitedTileCounts)) {
      return [[]];
    }
    if (isPairRemainderTileCounts(suitedTileCounts)) {
      return [[]];
    }
    return [];
  }

  const interpretations: ChiSequenceTriple[][] = [];
  const seenInterpretationKeys = new Set<string>();

  for (const sequence of presentSequences) {
    const nextCounts = getTileCountsAfterRemovingSequenceTriple(suitedTileCounts, sequence);
    if (nextCounts === null) {
      continue;
    }
    const subInterpretations = getSequenceInterpretationsForSuitedTileCounts(
      nextCounts,
      chiSequencesForSuit,
    );
    for (const subInterpretation of subInterpretations) {
      const interpretation: ChiSequenceTriple[] = [sequence, ...subInterpretation];
      const interpretationKey = getSequenceInterpretationsKey(interpretation);
      if (seenInterpretationKeys.has(interpretationKey)) {
        continue;
      }
      seenInterpretationKeys.add(interpretationKey);
      interpretations.push(interpretation);
    }
  }

  return interpretations;
}

function getCombinedSequenceInterpretationsAcrossSuits(
  suitInterpretations: readonly (readonly (readonly ChiSequenceTriple[])[])[],
): readonly (readonly ChiSequenceTriple[])[] {
  let combined: (readonly ChiSequenceTriple[])[] = [[]];
  for (const interpretationsForSuit of suitInterpretations) {
    const nextCombined: ChiSequenceTriple[][] = [];
    for (const prefix of combined) {
      for (const suitInterpretation of interpretationsForSuit) {
        nextCombined.push([...prefix, ...suitInterpretation]);
      }
    }
    combined = nextCombined;
  }
  return combined;
}

function getUniqueSequenceInterpretations(
  interpretations: readonly (readonly ChiSequenceTriple[])[],
): readonly (readonly ChiSequenceTriple[])[] {
  const uniqueInterpretations: ChiSequenceTriple[][] = [];
  const seenKeys = new Set<string>();
  for (const interpretation of interpretations) {
    const key = getSequenceInterpretationsKey(interpretation);
    if (seenKeys.has(key)) {
      continue;
    }
    seenKeys.add(key);
    uniqueInterpretations.push([...interpretation]);
  }
  return uniqueInterpretations;
}

export function getSequencesInterpretations(
  handTiles: readonly HandTile[],
  chiSequences: readonly ChiSequenceTriple[],
  ruleset: MatchRuleset,
): readonly (readonly ChiSequenceTriple[])[] {
  const suitInterpretations: (readonly (readonly ChiSequenceTriple[])[])[] = [];

  for (const suit of getNumberedSuitsInOrder()) {
    const suitedTiles = getSuitedTiles(handTiles, suit, ruleset);
    const suitedTileCounts = getTileCounts(suitedTiles);
    const chiSequencesForSuit = getChiSequenceTriplesForNumberedSuit(chiSequences, suit);
    const interpretationsForSuit = getSequenceInterpretationsForSuitedTileCounts(
      suitedTileCounts,
      chiSequencesForSuit,
    );
    suitInterpretations.push(interpretationsForSuit);
  }

  return getUniqueSequenceInterpretations(
    getCombinedSequenceInterpretationsAcrossSuits(suitInterpretations),
  );
}
