import type { FullSet } from '../types.js';
import {
  DRAGON_SCORING_TILES,
  isHonorScoringTile,
  isSuitedScoringTile,
  suitedRankOf,
  suitedSuitOf,
  type ScoringTile,
  WIND_SCORING_TILES,
} from '../scoring-tile.js';
import type { ParsedHand } from './parsed-hand.js';

export function hasSanshokuSequences(sequences: readonly FullSet[]): boolean {
  for (const sequence of sequences) {
    if (isHonorScoringTile(sequence.anchor)) continue;
    const rank = suitedRankOf(sequence.anchor);
    if (rank === null) continue;
    const suitsWith = new Set(
      sequences
        .filter((other) => isSuitedScoringTile(other.anchor) && suitedRankOf(other.anchor) === rank)
        .map((other) => suitedSuitOf(other.anchor)),
    );
    if (suitsWith.size === 3) return true;
  }
  return false;
}

export function hasSanshokuTriplets(triplets: readonly FullSet[]): boolean {
  for (const triplet of triplets) {
    if (isHonorScoringTile(triplet.anchor)) continue;
    const rank = suitedRankOf(triplet.anchor);
    if (rank === null) continue;
    const suitsWith = new Set(
      triplets
        .filter((other) => isSuitedScoringTile(other.anchor) && suitedRankOf(other.anchor) === rank)
        .map((other) => suitedSuitOf(other.anchor)),
    );
    if (suitsWith.size === 3) return true;
  }
  return false;
}

export function hasIttsuu(sequences: readonly FullSet[]): boolean {
  for (const suit of ['m', 'p', 's'] as const) {
    const starts = new Set(
      sequences
        .filter((sequence) => suitedSuitOf(sequence.anchor) === suit)
        .map((sequence) => suitedRankOf(sequence.anchor)),
    );
    if (starts.has(1) && starts.has(4) && starts.has(7)) return true;
  }
  return false;
}

export function isChuurenPoutou(_parsed: ParsedHand, tiles: readonly ScoringTile[]): boolean {
  const suited = tiles.filter(isSuitedScoringTile);
  if (suited.length !== tiles.length) return false;
  const suits = new Set(suited.map((tile) => suitedSuitOf(tile)));
  if (suits.size !== 1) return false;
  const suit = suitedSuitOf(suited[0]!)!;
  const counts = new Array<number>(9).fill(0);
  for (const tile of suited) {
    const rank = suitedRankOf(tile)!;
    counts[rank - 1]!++;
  }
  const need = [3, 1, 1, 1, 1, 1, 1, 1, 3];
  for (let index = 0; index < 9; index++) {
    if (counts[index]! < need[index]!) return false;
  }
  return true;
}

export function dragonTripletCount(triplets: readonly FullSet[]): number {
  return triplets.filter((triplet) => DRAGON_SCORING_TILES.includes(triplet.anchor)).length;
}

export function windTripletCount(triplets: readonly FullSet[]): number {
  return triplets.filter((triplet) => WIND_SCORING_TILES.includes(triplet.anchor)).length;
}
