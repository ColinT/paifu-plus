/** Minimal winning-shape checks (34-index space via {@link TileCatalog}). */

import { MeldKind } from '@paifu/game-protocol';
import { SetKind } from './scoring/set-kind.js';
import { HONOR } from './tile-identity.js';
import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-definition.js';

export { MAN, PIN, SOU, HONOR } from './tile-identity.js';

export type HandSet = {
  kind: SetKind.Sequence | SetKind.Triplet;
  start: number;
};

function canSequence(tileIndex: number): boolean {
  return tileIndex < HONOR && tileIndex % 9 <= 6;
}

function countsFromTiles(catalog: TileCatalog, tiles: readonly TileId[]): number[] {
  const tileCounts = new Array(34).fill(0);
  for (const tileId of tiles) tileCounts[catalog.identity34(tileId)]++;
  return tileCounts;
}

function decompose(counts: number[], setsNeeded: number): { sets: HandSet[]; pair: number }[] {
  const results: { sets: HandSet[]; pair: number }[] = [];
  const workingCounts = counts.slice();
  for (let pairIndex = 0; pairIndex < 34; pairIndex++) {
    if (workingCounts[pairIndex] < 2) continue;
    workingCounts[pairIndex] -= 2;
    for (const sets of extractSets(workingCounts, setsNeeded)) {
      results.push({ sets, pair: pairIndex });
    }
    workingCounts[pairIndex] += 2;
  }
  return results;
}

function extractSets(workingCounts: number[], need: number): HandSet[][] {
  if (need === 0) return workingCounts.every((value) => value === 0) ? [[]] : [];
  let tileIndex = 0;
  while (tileIndex < 34 && workingCounts[tileIndex] === 0) tileIndex++;
  if (tileIndex === 34) return [];
  const out: HandSet[][] = [];

  if (workingCounts[tileIndex] >= 3) {
    workingCounts[tileIndex] -= 3;
    for (const rest of extractSets(workingCounts, need - 1)) {
      out.push([{ kind: SetKind.Triplet, start: tileIndex }, ...rest]);
    }
    workingCounts[tileIndex] += 3;
  }
  if (
    canSequence(tileIndex) &&
    workingCounts[tileIndex + 1] > 0 &&
    workingCounts[tileIndex + 2] > 0
  ) {
    workingCounts[tileIndex]--;
    workingCounts[tileIndex + 1]--;
    workingCounts[tileIndex + 2]--;
    for (const rest of extractSets(workingCounts, need - 1)) {
      out.push([{ kind: SetKind.Sequence, start: tileIndex }, ...rest]);
    }
    workingCounts[tileIndex]++;
    workingCounts[tileIndex + 1]++;
    workingCounts[tileIndex + 2]++;
  }
  return out;
}

function isChiitoitsu(tileCounts: number[]): boolean {
  let pairs = 0;
  for (const count of tileCounts) {
    if (count === 2) pairs++;
    else if (count !== 0) return false;
  }
  return pairs === 7;
}

export function isCompleteHand(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  meldCount: number,
): boolean {
  const tileCounts = countsFromTiles(catalog, concealed);
  const setsNeeded = 4 - meldCount;
  if (meldCount === 0 && isChiitoitsu(tileCounts)) return true;
  return decompose(tileCounts, setsNeeded).length > 0;
}

export function waitingTiles(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  meldCount: number,
): TileId[] {
  const baseCounts = countsFromTiles(catalog, concealed);
  const waitTiles: TileId[] = [];
  for (let tileIndex = 0; tileIndex < 34; tileIndex++) {
    if (baseCounts[tileIndex] >= 4) continue;
    const candidate = catalog.representativeForIdentity34(tileIndex);
    baseCounts[tileIndex]++;
    if (isCompleteHand(catalog, [...concealed, candidate], meldCount)) {
      waitTiles.push(candidate);
    }
    baseCounts[tileIndex]--;
  }
  return waitTiles;
}

export function canWinWith(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  melds: readonly { kind: MeldKind }[],
  winningTile: TileId,
): boolean {
  const meldCount = melds.length;
  return isCompleteHand(catalog, [...concealed, winningTile], meldCount);
}

export function tileMatchesNormalized(
  catalog: TileCatalog,
  first: TileId,
  second: TileId,
): boolean {
  return catalog.sameIdentity(first, second);
}
