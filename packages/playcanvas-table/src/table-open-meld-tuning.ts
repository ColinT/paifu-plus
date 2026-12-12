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

export function createDefaultTableOpenMeldTuning(): TableOpenMeldTuningValues {
  return {
    [TableOpenMeldTuningKey.AlongPlayerRight]: 1.5,
    [TableOpenMeldTuningKey.AlongTowardSeat]: 0,
  };
}

let tableOpenMeldTuningValues = createDefaultTableOpenMeldTuning();

export function getTableOpenMeldTuningValues(): TableOpenMeldTuningValues {
  return { ...tableOpenMeldTuningValues };
}

export function setTableOpenMeldTuningValues(values: Partial<TableOpenMeldTuningValues>): void {
  tableOpenMeldTuningValues = {
    ...tableOpenMeldTuningValues,
    ...values,
  };
}

/** @internal test helper */
export function replaceTableOpenMeldTuningForTest(values: TableOpenMeldTuningValues): void {
  tableOpenMeldTuningValues = { ...values };
}
