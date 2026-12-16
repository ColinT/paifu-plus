import { OriginalSeat } from '@paifu/game-protocol';
import { describe, expect, it } from 'vitest';
import { getTedashiPhantomGapSlotIndex } from '../src/opponent-seat-hand/get-tedashi-phantom-gap-slot-index.js';

describe('getTedashiPhantomGapSlotIndex', () => {
  it('is deterministic for the same seed, seat, discard index, and hand size', () => {
    const first = getTedashiPhantomGapSlotIndex('replay-seed', OriginalSeat.South, 3, 14);
    const second = getTedashiPhantomGapSlotIndex('replay-seed', OriginalSeat.South, 3, 14);
    expect(first).toBe(second);
  });

  it('stays within [0, concealedCountBeforeDiscard)', () => {
    for (let discardIndex = 0; discardIndex < 8; discardIndex += 1) {
      const gapIndex = getTedashiPhantomGapSlotIndex(
        'replay-seed',
        OriginalSeat.West,
        discardIndex,
        13,
      );
      expect(gapIndex).toBeGreaterThanOrEqual(0);
      expect(gapIndex).toBeLessThan(13);
    }
  });

  it('varies with discard index when other inputs are fixed', () => {
    const indices = new Set<number>();
    for (let discardIndex = 0; discardIndex < 12; discardIndex += 1) {
      indices.add(
        getTedashiPhantomGapSlotIndex('replay-seed', OriginalSeat.North, discardIndex, 14),
      );
    }
    expect(indices.size).toBeGreaterThan(1);
  });
});
