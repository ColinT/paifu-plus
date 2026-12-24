import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat } from '@paifu/game-protocol';
import { getNextOriginalSeat } from './original-seat.js';

/**
 * Seats that take their turn after `fromSeat`, in turn order, excluding `fromSeat` itself.
 * Length is `seatCount - 1` (e.g. three callers after a four-player discard).
 */
export function getOriginalSeatsInTurnOrderAfterSeat(
  fromSeat: OriginalSeat,
  seatCount: number,
): readonly OriginalSeat[] {
  const compassSeatCount = ORIGINAL_SEATS_COMPASS_ORDER.length;
  if (seatCount < 2 || seatCount > compassSeatCount) {
    throw new Error(`seatCount must be between 2 and ${compassSeatCount}`);
  }
  const seats: OriginalSeat[] = [];
  let seat = getNextOriginalSeat(fromSeat);
  for (let step = 0; step < seatCount - 1; step += 1) {
    seats.push(seat);
    seat = getNextOriginalSeat(seat);
  }
  return seats;
}
