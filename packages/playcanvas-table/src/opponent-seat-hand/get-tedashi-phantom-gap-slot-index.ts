import type { OriginalSeat } from '@paifu/game-protocol';
import { seededRandom } from '@paifu/riichi-core';

/** Deterministic phantom gap index for an opponent tedashi discard animation. */
export function getTedashiPhantomGapSlotIndex(
  opponentTedashiAnimationSeed: string,
  originalSeat: OriginalSeat,
  discardIndex: number,
  concealedCountBeforeDiscard: number,
): number {
  const random = seededRandom(
    `${opponentTedashiAnimationSeed}:${originalSeat}:opponent-tedashi-gap:${discardIndex}`,
  );
  const slotCount = Math.max(1, concealedCountBeforeDiscard);
  return Math.floor(random() * slotCount);
}
