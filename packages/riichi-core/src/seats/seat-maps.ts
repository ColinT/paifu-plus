import type { SeatIndex } from '../seat.js';
import { KyokuSeat, KYOKU_SEATS_TURN_ORDER } from './kyoku-seat.js';
import {
  OriginalSeat,
  ORIGINAL_SEATS_COMPASS_ORDER,
  originalSeatOrdinal,
} from './original-seat.js';

const YONMA_PLAYER_COUNT = ORIGINAL_SEATS_COMPASS_ORDER.length;

export function originalSeatToSeatIndex(
  seat: OriginalSeat,
  dealerOriginalSeat: OriginalSeat,
): SeatIndex {
  const delta = originalSeatOrdinal(seat) - originalSeatOrdinal(dealerOriginalSeat);
  return ((delta + YONMA_PLAYER_COUNT) % YONMA_PLAYER_COUNT) as SeatIndex;
}

export function seatIndexToOriginalSeat(
  seatIndex: SeatIndex,
  dealerOriginalSeat: OriginalSeat,
): OriginalSeat {
  const dealerOrdinal = originalSeatOrdinal(dealerOriginalSeat);
  return ORIGINAL_SEATS_COMPASS_ORDER[(dealerOrdinal + seatIndex) % YONMA_PLAYER_COUNT]!;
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

export function getOriginalToKyokuSeatMap(
  dealerOriginalSeat: OriginalSeat,
): Readonly<Record<OriginalSeat, KyokuSeat>> {
  const seatMap = {} as Record<OriginalSeat, KyokuSeat>;
  for (const original of ORIGINAL_SEATS_COMPASS_ORDER) {
    seatMap[original] = originalSeatToKyokuSeat(original, dealerOriginalSeat);
  }
  return seatMap;
}
