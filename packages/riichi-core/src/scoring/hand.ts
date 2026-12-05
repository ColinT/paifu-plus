/**
 * Hand representation for scoring.
 *
 * Scoring works in "34-index" space, independent of aka/red flags:
 *   0..8   = 1m..9m
 *   9..17  = 1p..9p
 *   18..26 = 1s..9s
 *   27..33 = E, S, W, N, haku, hatsu, chun
 *
 * Aka-five information is tracked separately (as a count) for dora only.
 */

import type { TileCode as TenhouTile } from '../tiles.js';

export const MAN = 0,
  PIN = 9,
  SOU = 18,
  HONOR = 27;

/** tenhou code to 34-index (aka stripped: reds to plain five, +100 aka to plain). */
export function toIndex(tileCode: TenhouTile): number {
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

/** 34-index to representative tenhou code (plain, never aka). */
export function fromIndex(tileIndex: number): TenhouTile {
  if (tileIndex >= HONOR) return 41 + (tileIndex - HONOR);
  const suit = Math.floor(tileIndex / 9);
  const rank = (tileIndex % 9) + 1;
  return (suit === 0 ? 10 : suit === 1 ? 20 : 30) + rank;
}

export function isHonor(tileIndex: number): boolean {
  return tileIndex >= HONOR;
}
export function isTerminal(tileIndex: number): boolean {
  return !isHonor(tileIndex) && (tileIndex % 9 === 0 || tileIndex % 9 === 8);
}
export function isTerminalOrHonor(tileIndex: number): boolean {
  return isHonor(tileIndex) || isTerminal(tileIndex);
}
export function suitOf(tileIndex: number): number {
  return tileIndex < HONOR ? Math.floor(tileIndex / 9) : 3;
}
export function rankOf(tileIndex: number): number {
  return tileIndex < HONOR ? (tileIndex % 9) + 1 : 0;
}

/** Can a sequence start at 34-index tileIndex (tileIndex, tileIndex+1, tileIndex+2 in the same suit)? */
export function canSequence(tileIndex: number): boolean {
  return tileIndex < HONOR && tileIndex % 9 <= 6;
}

/** Build a counts[34] array from tenhou tiles. */
export function counts(tiles: TenhouTile[]): number[] {
  const tileCounts = new Array(34).fill(0);
  for (const tileCode of tiles) tileCounts[toIndex(tileCode)]++;
  return tileCounts;
}

/** Count aka dora among tiles (red fives and aka-on-any-tile). */
export function akaCount(tiles: TenhouTile[]): number {
  return tiles.filter(
    (tileCode) => tileCode === 51 || tileCode === 52 || tileCode === 53 || tileCode >= 100,
  ).length;
}

/** The dora tile produced by an indicator (next in sequence, wrapping). */
export function doraFromIndicator(indicator: TenhouTile): number {
  const tileIndex = toIndex(indicator);
  if (tileIndex >= HONOR) {
    const honorOffset = tileIndex - HONOR;
    if (honorOffset <= 3) return HONOR + ((honorOffset + 1) % 4); // winds E,S,W,N cycle
    return HONOR + 4 + ((honorOffset - 4 + 1) % 3); // dragons haku,hatsu,chun cycle
  }
  const suit = Math.floor(tileIndex / 9);
  const rank = tileIndex % 9; // 0..8
  return suit * 9 + ((rank + 1) % 9);
}
