import { TileCatalog, TileId, type MatchTileset } from '@paifu/riichi-core';

/**
 * Narrow kan-testing tileset: man suit plus honors only (no pin, no sou) — 17 catalog types
 * instead of the ladder yonma ruleset's 37, so any given value is far more likely to show up 3
 * or 4 times in a single hand, making pon/kan opportunities common for exercising kan logic.
 */
export const NARROW_KAN_TEST_CATALOG_TILE_IDS: readonly TileId[] = [
  TileId.Man1,
  TileId.Man2,
  TileId.Man3,
  TileId.Man4,
  TileId.Man5,
  TileId.Man5Red,
  TileId.Man6,
  TileId.Man7,
  TileId.Man8,
  TileId.Man9,
  TileId.HonorEast,
  TileId.HonorSouth,
  TileId.HonorWest,
  TileId.HonorNorth,
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorChun,
];

export const NARROW_KAN_TEST_WALL_TILE_IDS: readonly TileId[] = [
  TileId.Man1,
  TileId.Man1,
  TileId.Man1,
  TileId.Man1,
  TileId.Man2,
  TileId.Man2,
  TileId.Man2,
  TileId.Man2,
  TileId.Man3,
  TileId.Man3,
  TileId.Man3,
  TileId.Man3,
  TileId.Man4,
  TileId.Man4,
  TileId.Man4,
  TileId.Man4,
  TileId.Man5,
  TileId.Man5,
  TileId.Man5,
  TileId.Man5Red,
  TileId.Man6,
  TileId.Man6,
  TileId.Man6,
  TileId.Man6,
  TileId.Man7,
  TileId.Man7,
  TileId.Man7,
  TileId.Man7,
  TileId.Man8,
  TileId.Man8,
  TileId.Man8,
  TileId.Man8,
  TileId.Man9,
  TileId.Man9,
  TileId.Man9,
  TileId.Man9,
  TileId.HonorEast,
  TileId.HonorEast,
  TileId.HonorEast,
  TileId.HonorEast,
  TileId.HonorSouth,
  TileId.HonorSouth,
  TileId.HonorSouth,
  TileId.HonorSouth,
  TileId.HonorWest,
  TileId.HonorWest,
  TileId.HonorWest,
  TileId.HonorWest,
  TileId.HonorNorth,
  TileId.HonorNorth,
  TileId.HonorNorth,
  TileId.HonorNorth,
  TileId.HonorHaku,
  TileId.HonorHaku,
  TileId.HonorHaku,
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorHatsu,
  TileId.HonorHatsu,
  TileId.HonorHatsu,
  TileId.HonorChun,
  TileId.HonorChun,
  TileId.HonorChun,
  TileId.HonorChun,
];

export function narrowKanTestDrawDiscardTileset(): MatchTileset {
  if (NARROW_KAN_TEST_WALL_TILE_IDS.length !== 64) {
    throw new Error(`expected 64 wall tiles, got ${NARROW_KAN_TEST_WALL_TILE_IDS.length}`);
  }
  return {
    catalog: new TileCatalog(NARROW_KAN_TEST_CATALOG_TILE_IDS),
    wallTileIds: [...NARROW_KAN_TEST_WALL_TILE_IDS],
  };
}
