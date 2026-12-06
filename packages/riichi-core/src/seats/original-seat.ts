/** Fixed compass chair for the whole match (table East/South/West/North). */
export enum OriginalSeat {
  East = 'east',
  South = 'south',
  West = 'west',
  North = 'north',
}

export const ORIGINAL_SEATS_COMPASS_ORDER: readonly OriginalSeat[] = [
  OriginalSeat.East,
  OriginalSeat.South,
  OriginalSeat.West,
  OriginalSeat.North,
];

export function originalSeatOrdinal(seat: OriginalSeat): number {
  return ORIGINAL_SEATS_COMPASS_ORDER.indexOf(seat);
}
