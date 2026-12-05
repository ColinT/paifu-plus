/** Minimal winning-shape checks (34-index space). */

import { MeldKind } from '@paifu/game-protocol';
import { SetKind } from './scoring/set-kind.js';
import { normalizeTile, type TileCode } from './tiles.js';

export const MAN = 0;
export const PIN = 9;
export const SOU = 18;
export const HONOR = 27;

export function toIndex(tileCode: TileCode): number {
  let code = tileCode;
  if (code >= 100) code -= 100;
  if (code === 51) return MAN + 4;
  if (code === 52) return PIN + 4;
  if (code === 53) return SOU + 4;
  if (code >= 41) return HONOR + (code - 41);
  const suit = Math.floor(code / 10);
  const rank = code % 10;
  const base = suit === 1 ? MAN : suit === 2 ? PIN : SOU;
  return base + (rank - 1);
}

function canSequence(tileIndex: number): boolean {
  return tileIndex < HONOR && tileIndex % 9 <= 6;
}

export type HandSet = {
  kind: SetKind.Sequence | SetKind.Triplet;
  start: number;
};

export function countsFromTiles(tiles: readonly TileCode[]): number[] {
  const tileCounts = new Array(34).fill(0);
  for (const tileCode of tiles) tileCounts[toIndex(tileCode)]++;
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

function isChiitoitsu(counts: number[]): boolean {
  let pairs = 0;
  for (const count of counts) {
    if (count === 2) pairs++;
    else if (count !== 0) return false;
  }
  return pairs === 7;
}

export function isCompleteHand(concealed: readonly TileCode[], meldCount: number): boolean {
  const tileCounts = countsFromTiles(concealed);
  const setsNeeded = 4 - meldCount;
  if (meldCount === 0 && isChiitoitsu(tileCounts)) return true;
  return decompose(tileCounts, setsNeeded).length > 0;
}

export function waitingTiles(concealed: readonly TileCode[], meldCount: number): TileCode[] {
  const baseCounts = countsFromTiles(concealed);
  const waitTiles: TileCode[] = [];
  for (let tileIndex = 0; tileIndex < 34; tileIndex++) {
    if (baseCounts[tileIndex] >= 4) continue;
    baseCounts[tileIndex]++;
    if (isCompleteHand(concealed.concat([indexToRepresentativeTile(tileIndex)]), meldCount)) {
      waitTiles.push(indexToRepresentativeTile(tileIndex));
    }
    baseCounts[tileIndex]--;
  }
  return waitTiles;
}

function indexToRepresentativeTile(tileIndex: number): TileCode {
  if (tileIndex >= HONOR) return 41 + (tileIndex - HONOR);
  const suit = Math.floor(tileIndex / 9);
  const rank = (tileIndex % 9) + 1;
  return (suit === 0 ? 10 : suit === 1 ? 20 : 30) + rank;
}

/** True if `tile` would complete the hand (ron or tsumo). */
export function canWinWith(
  concealed: readonly TileCode[],
  melds: readonly { kind: MeldKind }[],
  winningTile: TileCode,
): boolean {
  const meldCount = melds.length;
  const all = concealed.concat([winningTile]);
  return isCompleteHand(all, meldCount);
}

export function tileMatchesNormalized(first: TileCode, second: TileCode): boolean {
  return normalizeTile(first) === normalizeTile(second);
}
