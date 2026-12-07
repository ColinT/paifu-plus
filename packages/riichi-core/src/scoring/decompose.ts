/** Decompose a hand into set partitions; detect complete hands and tenpai. */

import type { ScoringShapePolicy } from '../scoring-shape-policy.js';
import {
  ChiitoitsuMode,
  isChiitoitsu,
  type ChiitoitsuModeId,
  defaultChiitoitsuMode,
} from './chiitoitsu.js';
import {
  decrementScoringTileCount,
  emptyScoringTileCounts,
  getScoringTileCount,
  incrementScoringTileCount,
  KOKUSHI_SCORING_TILES,
  type ScoringTile,
  SCORING_TILES_ORDERED,
  type ScoringTileCounts,
} from './scoring-tile.js';
import { SetKind } from './set-kind.js';

export {
  ChiitoitsuMode,
  type ChiitoitsuModeId,
  defaultChiitoitsuMode,
  isChiitoitsu,
} from './chiitoitsu.js';

export interface HandSet {
  readonly kind: SetKind.Sequence | SetKind.Triplet;
  readonly anchor: ScoringTile;
}

export interface Decomposition {
  readonly sets: readonly HandSet[];
  readonly pair: ScoringTile;
}

export function decompose(
  counts: ScoringTileCounts,
  setsNeeded: number,
  shape: ScoringShapePolicy,
): Decomposition[] {
  const results: Decomposition[] = [];
  const working = emptyScoringTileCounts();
  for (const tile of SCORING_TILES_ORDERED) {
    working.set(tile, getScoringTileCount(counts, tile));
  }

  for (const pairTile of SCORING_TILES_ORDERED) {
    if (getScoringTileCount(working, pairTile) >= 2) {
      decrementScoringTileCount(working, pairTile);
      decrementScoringTileCount(working, pairTile);
      for (const sets of extractSets(working, setsNeeded, shape)) {
        results.push({ sets, pair: pairTile });
      }
      incrementScoringTileCount(working, pairTile);
      incrementScoringTileCount(working, pairTile);
    }
  }
  return results;
}

function extractSets(
  working: ScoringTileCounts,
  need: number,
  shape: ScoringShapePolicy,
): HandSet[][] {
  if (need === 0) {
    return SCORING_TILES_ORDERED.every((tile) => getScoringTileCount(working, tile) === 0)
      ? [[]]
      : [];
  }
  const tile = SCORING_TILES_ORDERED.find((entry) => getScoringTileCount(working, entry) > 0);
  if (!tile) return [];

  const out: HandSet[][] = [];

  if (getScoringTileCount(working, tile) >= 3) {
    decrementScoringTileCount(working, tile);
    decrementScoringTileCount(working, tile);
    decrementScoringTileCount(working, tile);
    for (const rest of extractSets(working, need - 1, shape)) {
      out.push([{ kind: SetKind.Triplet, anchor: tile }, ...rest]);
    }
    incrementScoringTileCount(working, tile);
    incrementScoringTileCount(working, tile);
    incrementScoringTileCount(working, tile);
  }

  const sequence = shape.sequenceFromAnchor(tile);
  if (
    sequence &&
    shape.canSequenceAnchor(tile) &&
    getScoringTileCount(working, sequence[1]!) > 0 &&
    getScoringTileCount(working, sequence[2]!) > 0
  ) {
    for (const member of sequence) decrementScoringTileCount(working, member);
    for (const rest of extractSets(working, need - 1, shape)) {
      out.push([{ kind: SetKind.Sequence, anchor: tile }, ...rest]);
    }
    for (const member of sequence) incrementScoringTileCount(working, member);
  }

  return out;
}

export function kokushiInfo(counts: ScoringTileCounts): { ok: boolean; thirteenWait: boolean } {
  let total = 0;
  let hasPair = false;
  for (const tile of SCORING_TILES_ORDERED) {
    const count = getScoringTileCount(counts, tile);
    if (!KOKUSHI_SCORING_TILES.includes(tile)) {
      if (count > 0) return { ok: false, thirteenWait: false };
      continue;
    }
    if (count === 0) return { ok: false, thirteenWait: false };
    if (count === 2) hasPair = true;
    if (count > 2) return { ok: false, thirteenWait: false };
    total += count;
  }
  return { ok: total === 14 && hasPair, thirteenWait: false };
}

export function isCompleteConcealed(
  counts: ScoringTileCounts,
  shape: ScoringShapePolicy,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): boolean {
  if (isChiitoitsu(counts, chiitoitsuMode)) return true;
  if (kokushiInfo(counts).ok) return true;
  return decompose(counts, 4, shape).length > 0;
}

export function isComplete(
  counts: ScoringTileCounts,
  meldCount: number,
  shape: ScoringShapePolicy,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): boolean {
  const setsNeeded = 4 - meldCount;
  if (meldCount === 0) {
    if (isChiitoitsu(counts, chiitoitsuMode) || kokushiInfo(counts).ok) return true;
  }
  return decompose(counts, setsNeeded, shape).length > 0;
}

export function waits(
  counts: ScoringTileCounts,
  meldCount: number,
  shape: ScoringShapePolicy,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): ScoringTile[] {
  const waitTiles: ScoringTile[] = [];
  for (const candidate of SCORING_TILES_ORDERED) {
    if (chiitoitsuMode === ChiitoitsuMode.Standard && getScoringTileCount(counts, candidate) >= 4) {
      continue;
    }
    incrementScoringTileCount(counts, candidate);
    if (isComplete(counts, meldCount, shape, chiitoitsuMode)) waitTiles.push(candidate);
    decrementScoringTileCount(counts, candidate);
  }
  return waitTiles;
}

export function isTenpai(
  counts: ScoringTileCounts,
  meldCount: number,
  shape: ScoringShapePolicy,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): boolean {
  return waits(counts, meldCount, shape, chiitoitsuMode).length > 0;
}
