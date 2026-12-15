import { describe, expect, it } from 'vitest';
import {
  NARROW_KAN_TEST_CATALOG_TILE_IDS,
  narrowKanTestDrawDiscardTileset,
} from '../src/draw-discard/narrow-kan-test-catalog.js';

describe('narrowKanTestDrawDiscardTileset', () => {
  it('builds a 136-tile wall from exactly 8 copies of each catalog value', () => {
    const tileset = narrowKanTestDrawDiscardTileset();
    expect(NARROW_KAN_TEST_CATALOG_TILE_IDS).toHaveLength(17);
    expect(tileset.wallTileIds).toHaveLength(17 * 8);
    for (const tileId of NARROW_KAN_TEST_CATALOG_TILE_IDS) {
      expect(tileset.wallTileIds.filter((wallTileId) => wallTileId === tileId)).toHaveLength(8);
    }
  });

  it('is narrower than the ladder yonma catalog, so repeats are more frequent', () => {
    // 17 catalog types vs. ladder yonma's 37 — fewer than half, by design.
    expect(NARROW_KAN_TEST_CATALOG_TILE_IDS.length).toBeLessThan(18);
  });
});
