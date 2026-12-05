import { HONOR, isHonor, suitOf } from '../hand.js';
import type { FullSet } from '../types.js';
import { DRAGON_TILES } from './constants.js';
import type { ParsedHand } from './parsed-hand.js';

export function hasSanshokuSequences(sequences: readonly FullSet[]): boolean {
  for (const sequence of sequences) {
    if (sequence.start >= HONOR) continue;
    const rank = sequence.start % 9;
    const suitsWith = new Set(
      sequences
        .filter((other) => other.start % 9 === rank && other.start < HONOR)
        .map((other) => suitOf(other.start)),
    );
    if (suitsWith.size === 3) return true;
  }
  return false;
}

export function hasSanshokuTriplets(triplets: readonly FullSet[]): boolean {
  for (const triplet of triplets) {
    if (triplet.start >= HONOR) continue;
    const rank = triplet.start % 9;
    const suitsWith = new Set(
      triplets
        .filter((other) => other.start < HONOR && other.start % 9 === rank)
        .map((other) => suitOf(other.start)),
    );
    if (suitsWith.size === 3) return true;
  }
  return false;
}

export function hasIttsuu(sequences: readonly FullSet[]): boolean {
  for (let suit = 0; suit < 3; suit++) {
    const starts = new Set(
      sequences
        .filter((sequence) => suitOf(sequence.start) === suit)
        .map((sequence) => sequence.start % 9),
    );
    if (starts.has(0) && starts.has(3) && starts.has(6)) return true;
  }
  return false;
}

export function isChuurenPoutou(_parsed: ParsedHand, tiles: readonly number[]): boolean {
  const suits = new Set(tiles.map((tile) => (tile < HONOR ? suitOf(tile) : 3)));
  if (suits.size !== 1 || tiles.some(isHonor)) return false;
  const suit = suitOf(tiles[0]!);
  const counts = new Array<number>(9).fill(0);
  for (const tile of tiles) counts[tile - suit * 9]!++;
  const need = [3, 1, 1, 1, 1, 1, 1, 1, 3];
  for (let index = 0; index < 9; index++) {
    if (counts[index]! < need[index]!) return false;
  }
  return true;
}

const DRAGONS = DRAGON_TILES as readonly number[];

export function dragonTripletCount(triplets: readonly FullSet[]): number {
  return triplets.filter((triplet) => DRAGONS.includes(triplet.start)).length;
}

export function windTripletCount(triplets: readonly FullSet[]): number {
  return triplets.filter((triplet) => triplet.start >= 27 && triplet.start <= 30).length;
}
