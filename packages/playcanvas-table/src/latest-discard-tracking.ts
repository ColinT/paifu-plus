import { ORIGINAL_SEATS_COMPASS_ORDER, type OriginalSeat } from '@paifu/game-protocol';
import type { TableSeatView } from './table-view-model.js';

/** Which pool slot the floating indicator currently marks; `null` when no discard is known. */
export type LatestDiscardLocation = {
  readonly seatIndex: number;
  readonly discardIndex: number;
} | null;

/**
 * Resolves {@link TableViewModel.latestDiscardOriginalSeat} to a concrete pool slot in the
 * current `seats`, purely from this one snapshot (no history across renders, so it stays correct
 * even when several turns are coalesced into one client update). `null` when there is no hint,
 * the hinted seat is unoccupied, or it has not discarded yet (e.g. the very first turn of a hand).
 */
export function getLatestDiscardLocation(
  seats: readonly TableSeatView[],
  latestDiscardOriginalSeat: OriginalSeat | null,
): LatestDiscardLocation {
  if (latestDiscardOriginalSeat === null) {
    return null;
  }
  const seatIndex = ORIGINAL_SEATS_COMPASS_ORDER.indexOf(latestDiscardOriginalSeat);
  const seat = seats[seatIndex];
  if (seat === undefined || !seat.isOccupied || seat.discards.length === 0) {
    return null;
  }
  return { seatIndex, discardIndex: seat.discards.length - 1 };
}
