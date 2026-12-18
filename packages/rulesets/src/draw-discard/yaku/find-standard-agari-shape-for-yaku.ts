import type { TileId } from '@paifu/tiles';
import {
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  getNumberedSuitSequenceTripleAfter,
} from '../agari/agari-canonical-tile-id.js';
import { AgariYakuMeldGroupKind, type AgariYakuMeldGroup } from './agari-yaku-meld-group.js';

export type StandardAgariShapeForYaku = {
  readonly pair: AgariYakuMeldGroup;
  readonly concealedGroups: readonly AgariYakuMeldGroup[];
};

function extractConcealedSetsInto(
  counts: Map<TileId, number>,
  setsNeeded: number,
  concealedGroups: AgariYakuMeldGroup[],
): boolean {
  if (setsNeeded === 0) {
    return AGARI_CANONICAL_TILE_IDS_IN_ORDER.every(
      (canonicalTileId) => (counts.get(canonicalTileId) ?? 0) === 0,
    );
  }
  let pivotTileId: TileId | null = null;
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    if ((counts.get(canonicalTileId) ?? 0) > 0) {
      pivotTileId = canonicalTileId;
      break;
    }
  }
  if (pivotTileId === null) {
    return false;
  }

  const pivotCount = counts.get(pivotTileId) ?? 0;
  if (pivotCount >= 3) {
    counts.set(pivotTileId, pivotCount - 3);
    concealedGroups.push({
      kind: AgariYakuMeldGroupKind.Triplet,
      tiles: [pivotTileId, pivotTileId, pivotTileId],
    });
    if (extractConcealedSetsInto(counts, setsNeeded - 1, concealedGroups)) {
      return true;
    }
    concealedGroups.pop();
    counts.set(pivotTileId, pivotCount);
  }

  const sequenceTriple = getNumberedSuitSequenceTripleAfter(pivotTileId);
  if (sequenceTriple !== null) {
    const [, middleTileId, endTileId] = sequenceTriple;
    const middleCount = counts.get(middleTileId) ?? 0;
    const endCount = counts.get(endTileId) ?? 0;
    if (pivotCount > 0 && middleCount > 0 && endCount > 0) {
      counts.set(pivotTileId, pivotCount - 1);
      counts.set(middleTileId, middleCount - 1);
      counts.set(endTileId, endCount - 1);
      concealedGroups.push({
        kind: AgariYakuMeldGroupKind.Sequence,
        tiles: [pivotTileId, middleTileId, endTileId],
      });
      if (extractConcealedSetsInto(counts, setsNeeded - 1, concealedGroups)) {
        return true;
      }
      concealedGroups.pop();
      counts.set(pivotTileId, pivotCount);
      counts.set(middleTileId, middleCount);
      counts.set(endTileId, endCount);
    }
  }

  return false;
}

export function findStandardAgariShapeForYaku(
  counts: Map<TileId, number>,
  concealedSetsNeeded: number,
): StandardAgariShapeForYaku | null {
  if (concealedSetsNeeded < 0) {
    return null;
  }
  const working = new Map(counts);
  for (const pairTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const pairCount = working.get(pairTileId) ?? 0;
    if (pairCount < 2) {
      continue;
    }
    working.set(pairTileId, pairCount - 2);
    const concealedGroups: AgariYakuMeldGroup[] = [];
    const scratch = new Map(working);
    if (extractConcealedSetsInto(scratch, concealedSetsNeeded, concealedGroups)) {
      return {
        pair: {
          kind: AgariYakuMeldGroupKind.Pair,
          tiles: [pairTileId, pairTileId],
        },
        concealedGroups,
      };
    }
    working.set(pairTileId, pairCount);
  }
  return null;
}
