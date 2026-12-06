import { DRAGON_SCORING_TILES, WIND_SCORING_TILES, type ScoringTile } from '../scoring-tile.js';
import type { FullSet } from '../types.js';

export function dragonTripletCount(triplets: readonly FullSet[]): number {
  return triplets.filter((triplet) => DRAGON_SCORING_TILES.includes(triplet.anchor)).length;
}

export function windTripletCount(triplets: readonly FullSet[]): number {
  return triplets.filter((triplet) => WIND_SCORING_TILES.includes(triplet.anchor)).length;
}
