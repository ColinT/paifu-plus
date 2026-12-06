import type { SeatIndex } from '../seat.js';
import { KyokuSeat, KYOKU_SEATS_TURN_ORDER } from './kyoku-seat.js';
import {
  OriginalSeat,
  ORIGINAL_SEATS_COMPASS_ORDER,
  originalSeatOrdinal,
} from './original-seat.js';

export function originalSeatToSeatIndex(
  seat: OriginalSeat,
  dealerOriginalSeat: OriginalSeat,
): SeatIndex {
  const delta = originalSeatOrdinal(seat) - originalSeatOrdinal(dealerOriginalSeat);
  return ((delta + 4) % 4) as SeatIndex;
}

export function seatIndexToOriginalSeat(
  seatIndex: SeatIndex,
  dealerOriginalSeat: OriginalSeat,
): OriginalSeat {
  const dealerOrd = originalSeatOrdinal(dealerOriginalSeat);
  return ORIGINAL_SEATS_COMPASS_ORDER[(dealerOrd + seatIndex) % 4]!;
}

export function originalSeatToKyokuSeat(
  seat: OriginalSeat,
  dealerOriginalSeat: OriginalSeat,
): KyokuSeat {
  return KYOKU_SEATS_TURN_ORDER[originalSeatToSeatIndex(seat, dealerOriginalSeat)]!;
}

export function kyokuSeatToOriginalSeat(
  kyokuSeat: KyokuSeat,
  dealerOriginalSeat: OriginalSeat,
): OriginalSeat {
  const index = KYOKU_SEATS_TURN_ORDER.indexOf(kyokuSeat);
  return seatIndexToOriginalSeat(index as SeatIndex, dealerOriginalSeat);
}
