import { KyokuSeat, KYOKU_SEATS_TURN_ORDER, kyokuSeatOrdinal } from './kyoku-seat.js';
import {
  OriginalSeat,
  ORIGINAL_SEATS_COMPASS_ORDER,
  originalSeatOrdinal,
} from './original-seat.js';

const YONMA_PLAYER_COUNT = ORIGINAL_SEATS_COMPASS_ORDER.length;

export function originalSeatToKyokuSeat(
  seat: OriginalSeat,
  dealerOriginalSeat: OriginalSeat,
): KyokuSeat {
  const delta = originalSeatOrdinal(seat) - originalSeatOrdinal(dealerOriginalSeat);
  const turnOrderIndex = (delta + YONMA_PLAYER_COUNT) % YONMA_PLAYER_COUNT;
  return KYOKU_SEATS_TURN_ORDER[turnOrderIndex]!;
}

export function kyokuSeatToOriginalSeat(
  kyokuSeat: KyokuSeat,
  dealerOriginalSeat: OriginalSeat,
): OriginalSeat {
  const dealerOrdinal = originalSeatOrdinal(dealerOriginalSeat);
  const turnOrderIndex = kyokuSeatOrdinal(kyokuSeat);
  return ORIGINAL_SEATS_COMPASS_ORDER[(dealerOrdinal + turnOrderIndex) % YONMA_PLAYER_COUNT]!;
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
