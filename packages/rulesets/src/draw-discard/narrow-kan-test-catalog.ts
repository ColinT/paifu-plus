import { createMatchTileset, TileId, type MatchTileset } from '@paifu/riichi-core';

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

/**
 * Copies of each catalog tile id placed in the wall — far above the physical 4-per-tile norm, so
 * every seat sees a 3rd or 4th matching tile often enough to exercise pon/kan without relying on
 * a long, unlikely random draw sequence.
 */
const NARROW_KAN_TEST_COPIES_PER_TILE_ID = 8;

export const NARROW_KAN_TEST_WALL_TILE_IDS: readonly TileId[] =
  NARROW_KAN_TEST_CATALOG_TILE_IDS.flatMap((tileId) =>
    Array<TileId>(NARROW_KAN_TEST_COPIES_PER_TILE_ID).fill(tileId),
  );

export function narrowKanTestDrawDiscardTileset(): MatchTileset {
  const expectedWallTileCount =
    NARROW_KAN_TEST_CATALOG_TILE_IDS.length * NARROW_KAN_TEST_COPIES_PER_TILE_ID;
  if (NARROW_KAN_TEST_WALL_TILE_IDS.length !== expectedWallTileCount) {
    throw new Error(
      `expected ${expectedWallTileCount} wall tiles, got ${NARROW_KAN_TEST_WALL_TILE_IDS.length}`,
    );
  }
  /** `Man5Red` is in the catalog for wall variety; aka han is off until `akaDoraTileIds` is set. */
  return createMatchTileset({
    catalogTileIds: NARROW_KAN_TEST_CATALOG_TILE_IDS,
    wallTileIds: NARROW_KAN_TEST_WALL_TILE_IDS,
    akaDoraTileIds: [],
  });
}
