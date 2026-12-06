import type { OriginalSeat } from '@paifu/riichi-core';
import { ORIGINAL_SEATS_COMPASS_ORDER } from '@paifu/riichi-core';
import type { SeatIndex } from '@paifu/riichi-core';

/** Wire JSON uses compass seat indices 0–3 (east→north). */
export function wireSeatFromOriginal(seat: OriginalSeat): SeatIndex {
  const index = ORIGINAL_SEATS_COMPASS_ORDER.indexOf(seat);
  return index as SeatIndex;
}

export function originalFromWireSeat(seat: SeatIndex): OriginalSeat {
  return ORIGINAL_SEATS_COMPASS_ORDER[seat]!;
}
