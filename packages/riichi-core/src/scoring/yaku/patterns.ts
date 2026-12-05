import { HONOR, isHonor, suitOf } from '../hand.js';
import type { FullSet } from '../types.js';
import { DRAGON_TILES } from './constants.js';
import type { ParsedHand } from './parsed-hand.js';

export function hasSanshokuSequences(sequences: readonly FullSet[]): boolean {
  for (const seq of sequences) {
    if (seq.start >= HONOR) continue;
    const rank = seq.start % 9;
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
  for (const trip of triplets) {
    if (trip.start >= HONOR) continue;
    const rank = trip.start % 9;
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
      sequences.filter((seq) => suitOf(seq.start) === suit).map((seq) => seq.start % 9),
    );
    if (starts.has(0) && starts.has(3) && starts.has(6)) return true;
  }
  return false;
}

export function isChuurenPoutou(parsed: ParsedHand, tiles: readonly number[]): boolean {
  const suits = new Set(tiles.map((tile) => (tile < HONOR ? suitOf(tile) : 3)));
  if (suits.size !== 1 || tiles.some(isHonor)) return false;
  const suit = suitOf(tiles[0]!);
  const counts = new Array<number>(9).fill(0);
  for (const tile of tiles) counts[tile - suit * 9]!++;
  const need = [3, 1, 1, 1, 1, 1, 1, 1, 3];
  for (let index = 0; index < 9; index++) {
    if (counts[index]! < need[index]!) return false;
  }
  void parsed;
  return true;
}

const DRAGONS = DRAGON_TILES as readonly number[];

export function dragonTripletCount(triplets: readonly FullSet[]): number {
  return triplets.filter((trip) => DRAGONS.includes(trip.start)).length;
}

export function windTripletCount(triplets: readonly FullSet[]): number {
  return triplets.filter((trip) => trip.start >= 27 && trip.start <= 30).length;
}
