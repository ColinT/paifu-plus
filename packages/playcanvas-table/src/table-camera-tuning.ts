export enum TableCameraTuningKey {
  FieldOfViewDegrees = 'fieldOfViewDegrees',
  DistanceBehindSeat = 'distanceBehindSeat',
  HeightAboveFelt = 'heightAboveFelt',
  LookDistanceTowardCenterFromSeat = 'lookDistanceTowardCenterFromSeat',
}

export type TableCameraTuningValues = Record<TableCameraTuningKey, number>;

export type TableCameraTuningSliderSpec = {
  readonly key: TableCameraTuningKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
};

export const TABLE_CAMERA_TUNING_SLIDER_SPECS: readonly TableCameraTuningSliderSpec[] = [
  {
    key: TableCameraTuningKey.FieldOfViewDegrees,
    label: 'Field of view (degrees)',
    min: 20,
    max: 70,
    step: 0.5,
  },
  {
    key: TableCameraTuningKey.DistanceBehindSeat,
    label: 'Distance behind seat',
    min: 0.4,
    max: 3.5,
    step: 0.05,
  },
  {
    key: TableCameraTuningKey.HeightAboveFelt,
    label: 'Height above felt',
    min: 3,
    max: 10,
    step: 0.05,
  },
  {
    key: TableCameraTuningKey.LookDistanceTowardCenterFromSeat,
    label: 'Look-at distance toward center',
    min: 0.5,
    max: 4,
    step: 0.05,
  },
];

export function createDefaultTableCameraTuning(): TableCameraTuningValues {
  return {
    [TableCameraTuningKey.FieldOfViewDegrees]: 35.5,
    [TableCameraTuningKey.DistanceBehindSeat]: 2.45,
    [TableCameraTuningKey.HeightAboveFelt]: 5.35,
    [TableCameraTuningKey.LookDistanceTowardCenterFromSeat]: 2.45,
  };
}

let tableCameraTuningValues = createDefaultTableCameraTuning();

export function getTableCameraTuningValues(): TableCameraTuningValues {
  return { ...tableCameraTuningValues };
}

export function setTableCameraTuningValues(
  patch: Partial<TableCameraTuningValues>,
): TableCameraTuningValues {
  tableCameraTuningValues = { ...tableCameraTuningValues, ...patch };
  return getTableCameraTuningValues();
}

export function resetTableCameraTuningValues(): TableCameraTuningValues {
  tableCameraTuningValues = createDefaultTableCameraTuning();
  return getTableCameraTuningValues();
}
