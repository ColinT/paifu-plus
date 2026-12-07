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
