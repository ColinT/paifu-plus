/** Seat index: 0 = East, 1 = South, 2 = West, 3 = North (relative to round dealer). */
export type SeatIndex = 0 | 1 | 2 | 3;

export const SEATS: readonly SeatIndex[] = [0, 1, 2, 3];

export function nextSeat(seat: SeatIndex): SeatIndex {
  return ((seat + 1) % 4) as SeatIndex;
}

export function seatOffset(from: SeatIndex, steps: number): SeatIndex {
  return ((from + steps + 4) % 4) as SeatIndex;
}

/** Relative seat from `observer` toward `target` (0 = self, 1 = right, 2 = across, 3 = left). */
export function relativeSeat(observer: SeatIndex, target: SeatIndex): SeatIndex {
  return ((target - observer + 4) % 4) as SeatIndex;
}
