import { TileId } from '@paifu/tiles';
import { getAgariCanonicalTileId } from '../agari/agari-canonical-tile-id.js';

/** Canonical 2–8 suited tiles (tanyao allowlist). */
export const TANYAO_CANONICAL_TILE_IDS: ReadonlySet<TileId> = new Set([
  TileId.Man2,
  TileId.Man3,
  TileId.Man4,
  TileId.Man5,
  TileId.Man6,
  TileId.Man7,
  TileId.Man8,
  TileId.Pin2,
  TileId.Pin3,
  TileId.Pin4,
  TileId.Pin5,
  TileId.Pin6,
  TileId.Pin7,
  TileId.Pin8,
  TileId.Sou2,
  TileId.Sou3,
  TileId.Sou4,
  TileId.Sou5,
  TileId.Sou6,
  TileId.Sou7,
  TileId.Sou8,
]);

const HONOR_CANONICAL_TILE_IDS: ReadonlySet<TileId> = new Set([
  TileId.HonorEast,
  TileId.HonorSouth,
  TileId.HonorWest,
  TileId.HonorNorth,
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorChun,
]);

const TERMINAL_CANONICAL_TILE_IDS: ReadonlySet<TileId> = new Set([
  TileId.Man1,
  TileId.Man9,
  TileId.Pin1,
  TileId.Pin9,
  TileId.Sou1,
  TileId.Sou9,
]);

export function getCanonicalAgariTileId(tileId: TileId): TileId {
  return getAgariCanonicalTileId(tileId);
}

export function isTanyaoCanonicalTile(tileId: TileId): boolean {
  return TANYAO_CANONICAL_TILE_IDS.has(getAgariCanonicalTileId(tileId));
}

export function isHonorCanonicalTile(tileId: TileId): boolean {
  return HONOR_CANONICAL_TILE_IDS.has(getAgariCanonicalTileId(tileId));
}

export function isTerminalCanonicalTile(tileId: TileId): boolean {
  return TERMINAL_CANONICAL_TILE_IDS.has(getAgariCanonicalTileId(tileId));
}

export function isTerminalOrHonorCanonicalTile(tileId: TileId): boolean {
  const canonical = getAgariCanonicalTileId(tileId);
  return TERMINAL_CANONICAL_TILE_IDS.has(canonical) || HONOR_CANONICAL_TILE_IDS.has(canonical);
}
