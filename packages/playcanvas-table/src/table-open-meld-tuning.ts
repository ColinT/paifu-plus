export enum TableOpenMeldTuningKey {
  /**
   * Extra reach, beyond the base gap past the hand row, to the fixed "corner" anchor where the
   * first-called meld's outer edge sits — see {@link getOpenMeldCornerAlongPlayerRight}. Later
   * melds fill the space between this corner and the hand row, so raising this value moves the
   * whole stack (and the gap in front of it) further from the hand without affecting ordering.
   */
  AlongPlayerRight = 'alongPlayerRight',
  AlongTowardSeat = 'alongTowardSeat',
}

export type TableOpenMeldTuningValues = Record<TableOpenMeldTuningKey, number>;

export function getTableOpenMeldTuningValues(): TableOpenMeldTuningValues {
  return {
    [TableOpenMeldTuningKey.AlongPlayerRight]: 1.5,
    [TableOpenMeldTuningKey.AlongTowardSeat]: 0,
  };
}
