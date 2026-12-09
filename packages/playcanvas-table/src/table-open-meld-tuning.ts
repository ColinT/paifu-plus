export enum TableOpenMeldTuningKey {
  AlongPlayerRight = 'alongPlayerRight',
  AlongTowardSeat = 'alongTowardSeat',
}

export type TableOpenMeldTuningValues = Record<TableOpenMeldTuningKey, number>;

function createDefaultTableOpenMeldTuning(): TableOpenMeldTuningValues {
  return {
    [TableOpenMeldTuningKey.AlongPlayerRight]: 1.4,
    [TableOpenMeldTuningKey.AlongTowardSeat]: -0.2,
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
