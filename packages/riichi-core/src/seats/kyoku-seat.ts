/** Dealer-relative position during one kyoku (wind order). */
export enum KyokuSeat {
  Dealer = 'dealer',
  Right = 'right',
  Across = 'across',
  Left = 'left',
}

export const KYOKU_SEATS_TURN_ORDER: readonly KyokuSeat[] = [
  KyokuSeat.Dealer,
  KyokuSeat.Right,
  KyokuSeat.Across,
  KyokuSeat.Left,
];

export function kyokuSeatOrdinal(kyokuSeat: KyokuSeat): number {
  const index = KYOKU_SEATS_TURN_ORDER.indexOf(kyokuSeat);
  if (index < 0) {
    throw new Error(`invalid kyoku seat: ${String(kyokuSeat)}`);
  }
  return index;
}
