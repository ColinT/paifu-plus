import { Wind } from '@paifu/game-protocol';
import {
  TILE_IDENTITIES_ORDERED,
  TileIdentity,
  identity34,
  isHonorIdentity,
} from '../tile-identity.js';
import type { TileCatalog } from '../tile-catalog.js';
import type { TileId } from '../tile-definition.js';

/** Scoring-side name for {@link TileIdentity} (same string enum values). */
export const ScoringTile = TileIdentity;
export type ScoringTile = TileIdentity;

export const SCORING_TILES_ORDERED = TILE_IDENTITIES_ORDERED;

export const DRAGON_SCORING_TILES: readonly ScoringTile[] = [
  TileIdentity.Haku,
  TileIdentity.Hatsu,
  TileIdentity.Chun,
];

export const WIND_SCORING_TILES: readonly ScoringTile[] = [
  TileIdentity.East,
  TileIdentity.South,
  TileIdentity.West,
  TileIdentity.North,
];

export const KOKUSHI_SCORING_TILES: readonly ScoringTile[] = [
  TileIdentity.M1,
  TileIdentity.M9,
  TileIdentity.P1,
  TileIdentity.P9,
  TileIdentity.S1,
  TileIdentity.S9,
  TileIdentity.East,
  TileIdentity.South,
  TileIdentity.West,
  TileIdentity.North,
  TileIdentity.Haku,
  TileIdentity.Hatsu,
  TileIdentity.Chun,
];

export const GREEN_SCORING_TILE_SET = new Set<ScoringTile>([
  TileIdentity.S2,
  TileIdentity.S3,
  TileIdentity.S4,
  TileIdentity.S6,
  TileIdentity.S8,
  TileIdentity.Hatsu,
]);

export type ScoringTileCounts = Map<ScoringTile, number>;

export function emptyScoringTileCounts(): ScoringTileCounts {
  return new Map(SCORING_TILES_ORDERED.map((tile) => [tile, 0]));
}

export function scoringTileFromIdentity(identity: TileIdentity): ScoringTile {
  return identity;
}

export function scoringTileFor(catalog: TileCatalog, tileId: TileId): ScoringTile {
  return catalog.definition(tileId).identity;
}

export function windToScoringTile(wind: Wind): ScoringTile {
  switch (wind) {
    case Wind.East:
      return TileIdentity.East;
    case Wind.South:
      return TileIdentity.South;
    case Wind.West:
      return TileIdentity.West;
    case Wind.North:
      return TileIdentity.North;
    default: {
      const _exhaustive: never = wind;
      return _exhaustive;
    }
  }
}

export function scoringTileToWind(tile: ScoringTile): Wind | null {
  switch (tile) {
    case TileIdentity.East:
      return Wind.East;
    case TileIdentity.South:
      return Wind.South;
    case TileIdentity.West:
      return Wind.West;
    case TileIdentity.North:
      return Wind.North;
    default:
      return null;
  }
}

export function seatWind(dealerSeat: number, seat: number): Wind {
  return [Wind.East, Wind.South, Wind.West, Wind.North][(seat - dealerSeat + 4) % 4]!;
}

export function roundWind(round: number): Wind {
  return [Wind.East, Wind.South, Wind.West, Wind.North][Math.floor(round / 4) % 4]!;
}

export function isHonorScoringTile(tile: ScoringTile): boolean {
  return isHonorIdentity(tile);
}

export function isSuitedScoringTile(tile: ScoringTile): boolean {
  return !isHonorScoringTile(tile);
}

export function suitedSuitOf(tile: ScoringTile): 'm' | 'p' | 's' | null {
  if (tile.startsWith('riichi.m.')) return 'm';
  if (tile.startsWith('riichi.p.')) return 'p';
  if (tile.startsWith('riichi.s.')) return 's';
  return null;
}

export function suitedRankOf(tile: ScoringTile): number | null {
  const suit = suitedSuitOf(tile);
  if (!suit) return null;
  return Number(tile.slice(`riichi.${suit}.`.length));
}

export function canSequenceAnchor(tile: ScoringTile): boolean {
  const rank = suitedRankOf(tile);
  return rank !== null && rank <= 7;
}

export function sequenceTilesFromAnchor(anchor: ScoringTile): readonly ScoringTile[] | null {
  if (!canSequenceAnchor(anchor)) return null;
  const suit = suitedSuitOf(anchor)!;
  const rank = suitedRankOf(anchor)!;
  return [
    anchor,
    `riichi.${suit}.${rank + 1}` as ScoringTile,
    `riichi.${suit}.${rank + 2}` as ScoringTile,
  ];
}

export function sequenceContainsTile(anchor: ScoringTile, tile: ScoringTile): boolean {
  const members = sequenceTilesFromAnchor(anchor);
  if (!members) return anchor === tile;
  return members.includes(tile);
}

export function isTerminalScoringTile(tile: ScoringTile): boolean {
  const rank = suitedRankOf(tile);
  return rank === 1 || rank === 9;
}

export function isTerminalOrHonorScoringTile(tile: ScoringTile): boolean {
  return isHonorScoringTile(tile) || isTerminalScoringTile(tile);
}

export function scoringTileCounts(
  catalog: TileCatalog,
  tiles: readonly TileId[],
): ScoringTileCounts {
  const counts = emptyScoringTileCounts();
  for (const tileId of tiles) {
    const key = scoringTileFor(catalog, tileId);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export function getScoringTileCount(counts: ScoringTileCounts, tile: ScoringTile): number {
  return counts.get(tile) ?? 0;
}

export function setScoringTileCount(
  counts: ScoringTileCounts,
  tile: ScoringTile,
  value: number,
): void {
  counts.set(tile, value);
}

export function incrementScoringTileCount(counts: ScoringTileCounts, tile: ScoringTile): void {
  counts.set(tile, getScoringTileCount(counts, tile) + 1);
}

export function decrementScoringTileCount(counts: ScoringTileCounts, tile: ScoringTile): void {
  counts.set(tile, getScoringTileCount(counts, tile) - 1);
}

export function representativeTileId(scoringTile: ScoringTile): TileId {
  return scoringTile;
}

/** @internal Numeric index for sequence / terminal helpers shared with catalog dora. */
export function scoringTileIndex(tile: ScoringTile): number {
  return identity34(tile);
}
