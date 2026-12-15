import type { OriginalSeat } from '@paifu/game-protocol';
import { seededRandom } from '@paifu/riichi-core';

/**
 * Deterministic phantom gap index for an opponent tedashi discard animation. Uses the same match
 * wall seed as shuffle/dice — not the discarded tile or its sorted hand index.
 */
export function getTedashiPhantomGapSlotIndex(
  matchWallSeed: string,
  originalSeat: OriginalSeat,
  discardIndex: number,
  concealedCountBeforeDiscard: number,
): number {
  const random = seededRandom(
    `${matchWallSeed}:${originalSeat}:opponent-tedashi-gap:${discardIndex}`,
  );
  const slotCount = Math.max(1, concealedCountBeforeDiscard);
  return Math.floor(random() * slotCount);
}