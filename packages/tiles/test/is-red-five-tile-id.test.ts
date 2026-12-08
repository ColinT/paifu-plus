import { describe, expect, it } from 'vitest';
import { isRedFiveTileId } from '../src/is-red-five-tile-id.js';
import { TileId } from '../src/tile-id.js';

describe('isRedFiveTileId', () => {
  it('is true for native red five tile ids', () => {
    expect(isRedFiveTileId(TileId.Man5Red)).toBe(true);
    expect(isRedFiveTileId(TileId.Pin5Red)).toBe(true);
    expect(isRedFiveTileId(TileId.Sou5Red)).toBe(true);
  });

  it('is false for plain fives and other tiles', () => {
    expect(isRedFiveTileId(TileId.Man5)).toBe(false);
    expect(isRedFiveTileId(TileId.Man1)).toBe(false);
  });
});
