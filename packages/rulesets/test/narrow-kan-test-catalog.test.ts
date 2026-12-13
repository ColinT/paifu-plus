import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import {
  NARROW_KAN_TEST_CATALOG_TILE_IDS,
  narrowKanTestDrawDiscardTileset,
} from '../src/draw-discard/narrow-kan-test-catalog.js';

describe('narrowKanTestDrawDiscardTileset', () => {
  it('builds a 64-tile wall from exactly 4 copies of each catalog value (Man5 split plain/red)', () => {
    const tileset = narrowKanTestDrawDiscardTileset();
    expect(tileset.wallTileIds).toHaveLength(64);
    expect(NARROW_KAN_TEST_CATALOG_TILE_IDS).toHaveLength(17);
    for (const tileId of NARROW_KAN_TEST_CATALOG_TILE_IDS) {
      if (tileId === TileId.Man5 || tileId === TileId.Man5Red) {
        continue;
      }
      expect(tileset.wallTileIds.filter((wallTileId) => wallTileId === tileId)).toHaveLength(4);
    }
    const man5Count = tileset.wallTileIds.filter((tileId) => tileId === TileId.Man5).length;
    const man5RedCount = tileset.wallTileIds.filter((tileId) => tileId === TileId.Man5Red).length;
    expect(man5Count + man5RedCount).toBe(4);
  });

  it('is narrower than the ladder yonma catalog, so repeats are more frequent', () => {
    // 17 catalog types vs. ladder yonma's 37 — fewer than half, by design.
    expect(NARROW_KAN_TEST_CATALOG_TILE_IDS.length).toBeLessThan(18);
  });
});
