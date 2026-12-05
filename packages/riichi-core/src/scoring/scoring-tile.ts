import { Wind } from '@paifu/game-protocol';
import type { TileCatalog } from '../tile-catalog.js';
import type { TileId } from '../tile-definition.js';
import type { TileIdentity } from '../tile-identity.js';

/** Canonical scoring identity for one suited rank or honor (not red vs plain). */
export enum ScoringTile {
  M1 = 'riichi.m.1',
  M2 = 'riichi.m.2',
  M3 = 'riichi.m.3',
  M4 = 'riichi.m.4',
  M5 = 'riichi.m.5',
  M6 = 'riichi.m.6',
  M7 = 'riichi.m.7',
  M8 = 'riichi.m.8',
  M9 = 'riichi.m.9',
  P1 = 'riichi.p.1',
  P2 = 'riichi.p.2',
  P3 = 'riichi.p.3',
  P4 = 'riichi.p.4',
  P5 = 'riichi.p.5',
  P6 = 'riichi.p.6',
  P7 = 'riichi.p.7',
  P8 = 'riichi.p.8',
  P9 = 'riichi.p.9',
  S1 = 'riichi.s.1',
  S2 = 'riichi.s.2',
  S3 = 'riichi.s.3',
  S4 = 'riichi.s.4',
  S5 = 'riichi.s.5',
  S6 = 'riichi.s.6',
  S7 = 'riichi.s.7',
  S8 = 'riichi.s.8',
  S9 = 'riichi.s.9',
  East = 'riichi.z.east',
  South = 'riichi.z.south',
  West = 'riichi.z.west',
  North = 'riichi.z.north',
  Haku = 'riichi.z.haku',
  Hatsu = 'riichi.z.hatsu',
  Chun = 'riichi.z.chun',
}

export const SCORING_TILES_ORDERED: readonly ScoringTile[] = [
  ScoringTile.M1,
  ScoringTile.M2,
  ScoringTile.M3,
  ScoringTile.M4,
  ScoringTile.M5,
  ScoringTile.M6,
  ScoringTile.M7,
  ScoringTile.M8,
  ScoringTile.M9,
  ScoringTile.P1,
  ScoringTile.P2,
  ScoringTile.P3,
  ScoringTile.P4,
  ScoringTile.P5,
  ScoringTile.P6,
  ScoringTile.P7,
  ScoringTile.P8,
  ScoringTile.P9,
  ScoringTile.S1,
  ScoringTile.S2,
  ScoringTile.S3,
  ScoringTile.S4,
  ScoringTile.S5,
  ScoringTile.S6,
  ScoringTile.S7,
  ScoringTile.S8,
  ScoringTile.S9,
  ScoringTile.East,
  ScoringTile.South,
  ScoringTile.West,
  ScoringTile.North,
  ScoringTile.Haku,
  ScoringTile.Hatsu,
  ScoringTile.Chun,
];

export const DRAGON_SCORING_TILES: readonly ScoringTile[] = [
  ScoringTile.Haku,
  ScoringTile.Hatsu,
  ScoringTile.Chun,
];

export const WIND_SCORING_TILES: readonly ScoringTile[] = [
  ScoringTile.East,
  ScoringTile.South,
  ScoringTile.West,
  ScoringTile.North,
];

export const KOKUSHI_SCORING_TILES: readonly ScoringTile[] = [
  ScoringTile.M1,
  ScoringTile.M9,
  ScoringTile.P1,
  ScoringTile.P9,
  ScoringTile.S1,
  ScoringTile.S9,
  ScoringTile.East,
  ScoringTile.South,
  ScoringTile.West,
  ScoringTile.North,
  ScoringTile.Haku,
  ScoringTile.Hatsu,
  ScoringTile.Chun,
];

export const GREEN_SCORING_TILE_SET = new Set<ScoringTile>([
  ScoringTile.S2,
  ScoringTile.S3,
  ScoringTile.S4,
  ScoringTile.S6,
  ScoringTile.S8,
  ScoringTile.Hatsu,
]);

export type ScoringTileCounts = Map<ScoringTile, number>;

export function emptyScoringTileCounts(): ScoringTileCounts {
  return new Map(SCORING_TILES_ORDERED.map((tile) => [tile, 0]));
}

export function scoringTileFromIdentity(identity: TileIdentity): ScoringTile {
  if (identity.kind === 'honor') {
    return `riichi.z.${identity.honor}` as ScoringTile;
  }
  return `riichi.${identity.suit}.${identity.rank}` as ScoringTile;
}

export function scoringTileFor(catalog: TileCatalog, tileId: TileId): ScoringTile {
  return scoringTileFromIdentity(catalog.definition(tileId).identity);
}

export function windToScoringTile(wind: Wind): ScoringTile {
  switch (wind) {
    case Wind.East:
      return ScoringTile.East;
    case Wind.South:
      return ScoringTile.South;
    case Wind.West:
      return ScoringTile.West;
    case Wind.North:
      return ScoringTile.North;
    default: {
      const _exhaustive: never = wind;
      return _exhaustive;
    }
  }
}

export function scoringTileToWind(tile: ScoringTile): Wind | null {
  switch (tile) {
    case ScoringTile.East:
      return Wind.East;
    case ScoringTile.South:
      return Wind.South;
    case ScoringTile.West:
      return Wind.West;
    case ScoringTile.North:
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
  return SCORING_TILES_ORDERED.indexOf(tile) >= 27;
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
