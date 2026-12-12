import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat } from '@paifu/game-protocol';

/**
 * Fixed physical compass-order index for `originalSeat` (0=East, 1=South, 2=West, 3=North) —
 * the only place seat identity should turn into a numeric index, for indexing fixed-size
 * compass-ordered arrays ({@link COMPASS_SEAT_WORLD_POSITIONS}, per-seat tuning arrays, …).
 * Everything else should carry `OriginalSeat` itself, not this ordinal.
 */
export function getCompassOrderIndexForOriginalSeat(originalSeat: OriginalSeat): number {
  const index = ORIGINAL_SEATS_COMPASS_ORDER.indexOf(originalSeat);
  if (index < 0) {
    throw new Error(`Unknown original seat: ${String(originalSeat)}`);
  }
  return index;
}

/** Rotates `startingFrom` forward by `stepsAway` compass seats (wraps East→South→West→North→East). */
export function getOriginalSeatRotatedFrom(
  startingFrom: OriginalSeat,
  stepsAway: number,
): OriginalSeat {
  const startIndex = getCompassOrderIndexForOriginalSeat(startingFrom);
  const rotatedIndex = (startIndex + stepsAway) % ORIGINAL_SEATS_COMPASS_ORDER.length;
  return ORIGINAL_SEATS_COMPASS_ORDER[rotatedIndex]!;
}
