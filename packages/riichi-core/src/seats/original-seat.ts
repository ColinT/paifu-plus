export { OriginalSeat, ORIGINAL_SEATS_COMPASS_ORDER } from '@paifu/game-protocol';

import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat } from '@paifu/game-protocol';

export function originalSeatOrdinal(seat: OriginalSeat): number {
  return ORIGINAL_SEATS_COMPASS_ORDER.indexOf(seat);
}

export function getNextOriginalSeat(seat: OriginalSeat): OriginalSeat {
  const ordinal = originalSeatOrdinal(seat);
  return ORIGINAL_SEATS_COMPASS_ORDER[(ordinal + 1) % ORIGINAL_SEATS_COMPASS_ORDER.length]!;
}

/**
 * Identity layout only: lobby chair {@code i} → {@link ORIGINAL_SEATS_COMPASS_ORDER}[{@code i}].
 * In-match mapping uses {@link getOriginalSeatForLobbyChairIndex} on {@link MatchContext.originalSeatByLobbyChairIndex}.
 */
export function originalSeatFromCompassIndex(chairIndex: number): OriginalSeat {
  const originalSeat = ORIGINAL_SEATS_COMPASS_ORDER[chairIndex];
  if (originalSeat === undefined) {
    throw new Error(`compass chair index out of range: ${chairIndex}`);
  }
  return originalSeat;
}
