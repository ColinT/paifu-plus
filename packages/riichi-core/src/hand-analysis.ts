/** Minimal winning-shape checks (34-index space). */

import { SetKind } from './scoring/set-kind.js';
import { normalizeTile, type TileCode } from './tiles.js';

export const MAN = 0;
export const PIN = 9;
export const SOU = 18;
export const HONOR = 27;

export function toIndex(t: TileCode): number {
  let code = t;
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

function canSequence(i: number): boolean {
  return i < HONOR && i % 9 <= 6;
}

export type HandSet = {
  kind: SetKind.Sequence | SetKind.Triplet;
  start: number;
};

export function countsFromTiles(tiles: readonly TileCode[]): number[] {
  const c = new Array(34).fill(0);
  for (const t of tiles) c[toIndex(t)]++;
  return c;
}

function decompose(counts: number[], setsNeeded: number): { sets: HandSet[]; pair: number }[] {
  const results: { sets: HandSet[]; pair: number }[] = [];
  const c = counts.slice();
  for (let p = 0; p < 34; p++) {
    if (c[p] < 2) continue;
    c[p] -= 2;
    for (const sets of extractSets(c, setsNeeded)) results.push({ sets, pair: p });
    c[p] += 2;
  }
  return results;
}

function extractSets(counts: number[], need: number): HandSet[][] {
  if (need === 0) return counts.every((value) => value === 0) ? [[]] : [];
  let tileIndex = 0;
  while (tileIndex < 34 && counts[tileIndex] === 0) tileIndex++;
  if (tileIndex === 34) return [];
  const out: HandSet[][] = [];

  if (counts[tileIndex] >= 3) {
    counts[tileIndex] -= 3;
    for (const rest of extractSets(counts, need - 1)) {
      out.push([{ kind: SetKind.Triplet, start: tileIndex }, ...rest]);
    }
    counts[tileIndex] += 3;
  }
  if (canSequence(tileIndex) && counts[tileIndex + 1] > 0 && counts[tileIndex + 2] > 0) {
    counts[tileIndex]--;
    counts[tileIndex + 1]--;
    counts[tileIndex + 2]--;
    for (const rest of extractSets(counts, need - 1)) {
      out.push([{ kind: SetKind.Sequence, start: tileIndex }, ...rest]);
    }
    counts[tileIndex]++;
    counts[tileIndex + 1]++;
    counts[tileIndex + 2]++;
  }
  return out;
}

function isChiitoitsu(counts: number[]): boolean {
  let pairs = 0;
  for (const x of counts) {
    if (x === 2) pairs++;
    else if (x !== 0) return false;
  }
  return pairs === 7;
}

export function isCompleteHand(concealed: readonly TileCode[], meldCount: number): boolean {
  const c = countsFromTiles(concealed);
  const setsNeeded = 4 - meldCount;
  if (meldCount === 0 && isChiitoitsu(c)) return true;
  return decompose(c, setsNeeded).length > 0;
}

export function waitingTiles(concealed: readonly TileCode[], meldCount: number): TileCode[] {
  const base = countsFromTiles(concealed);
  const waits: TileCode[] = [];
  for (let idx = 0; idx < 34; idx++) {
    if (base[idx] >= 4) continue;
    base[idx]++;
    if (isCompleteHand(concealed.concat([indexToRepresentativeTile(idx)]), meldCount)) {
      waits.push(indexToRepresentativeTile(idx));
    }
    base[idx]--;
  }
  return waits;
}

function indexToRepresentativeTile(i: number): TileCode {
  if (i >= HONOR) return 41 + (i - HONOR);
  const suit = Math.floor(i / 9);
  const rank = (i % 9) + 1;
  return (suit === 0 ? 10 : suit === 1 ? 20 : 30) + rank;
}

/** True if `tile` would complete the hand (ron or tsumo). */
export function canWinWith(
  concealed: readonly TileCode[],
  melds: readonly { kind: string }[],
  winningTile: TileCode,
): boolean {
  const meldCount = melds.length;
  const all = concealed.concat([winningTile]);
  return isCompleteHand(all, meldCount);
}

export function tileMatchesNormalized(a: TileCode, b: TileCode): boolean {
  return normalizeTile(a) === normalizeTile(b);
}
