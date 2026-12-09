import { describe, expect, it } from 'vitest';
import { getOpenMeldCalledTileIndex } from '../src/get-open-meld-called-tile-index.js';

describe('getOpenMeldCalledTileIndex', () => {
  it('returns an end index for a discarder beside the owner', () => {
    const index = getOpenMeldCalledTileIndex(0, 1);
    expect(index === 0 || index === 2).toBe(true);
  });

  it('returns the middle index when the discarder is across the table', () => {
    expect(getOpenMeldCalledTileIndex(0, 2)).toBe(1);
  });
});
