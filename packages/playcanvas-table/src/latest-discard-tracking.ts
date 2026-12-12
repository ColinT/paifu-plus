import type { TableSeatView } from './table-view-model.js';

/** Which pool slot the floating rhomboid currently marks; `null` when no single discard is known. */
export type LatestDiscardLocation = {
  readonly seatIndex: number;
  readonly discardIndex: number;
} | null;

function getOccupiedDiscardCount(seat: TableSeatView): number {
  return seat.isOccupied ? seat.discards.length : 0;
}

/**
 * The single seat whose discard count grew by exactly one since the previous call, or `null` when
 * no seat grew by exactly one — first load (no previous counts yet), a call just removed a pond
 * tile (a count went down), or more than one seat changed at once.
 */
function getSeatIndexWithOneNewDiscard(
  seats: readonly TableSeatView[],
  previousDiscardCountBySeat: readonly (number | undefined)[],
): number | null {
  let onlyGrownSeatIndex: number | null = null;
  let grownSeatCount = 0;
  seats.forEach((seat, seatIndex) => {
    const previousCount = previousDiscardCountBySeat[seatIndex];
    const currentCount = getOccupiedDiscardCount(seat);
    if (previousCount !== undefined && currentCount === previousCount + 1) {
      grownSeatCount += 1;
      onlyGrownSeatIndex = seatIndex;
    }
  });
  return grownSeatCount === 1 ? onlyGrownSeatIndex : null;
}

function isLatestDiscardLocationStillValid(
  location: LatestDiscardLocation,
  seats: readonly TableSeatView[],
): boolean {
  if (location === null) {
    return false;
  }
  const seat = seats[location.seatIndex];
  return seat !== undefined && seat.isOccupied && location.discardIndex < seat.discards.length;
}

/**
 * Next {@link LatestDiscardLocation} marker position, diffing `seats` against each seat's
 * previous discard count. Moves to whichever seat gained exactly one discard; otherwise keeps the
 * current marker if it still points at a real discard, or clears it (ambiguous changes, a claimed
 * discard, or no history yet never show a guess).
 */
export function getNextLatestDiscardLocation(
  seats: readonly TableSeatView[],
  previousDiscardCountBySeat: readonly (number | undefined)[],
  currentLocation: LatestDiscardLocation,
): LatestDiscardLocation {
  const grownSeatIndex = getSeatIndexWithOneNewDiscard(seats, previousDiscardCountBySeat);
  if (grownSeatIndex !== null) {
    return {
      seatIndex: grownSeatIndex,
      discardIndex: getOccupiedDiscardCount(seats[grownSeatIndex]!) - 1,
    };
  }
  return isLatestDiscardLocationStillValid(currentLocation, seats) ? currentLocation : null;
}

export function getDiscardCountBySeat(seats: readonly TableSeatView[]): number[] {
  return seats.map((seat) => getOccupiedDiscardCount(seat));
}
