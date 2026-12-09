export enum TableCameraTuningKey {
  FieldOfViewDegrees = 'fieldOfViewDegrees',
  DistanceBehindSeat = 'distanceBehindSeat',
  HeightAboveFelt = 'heightAboveFelt',
  LookDistanceTowardCenterFromSeat = 'lookDistanceTowardCenterFromSeat',
}

export type TableCameraTuningValues = Record<TableCameraTuningKey, number>;

export function getTableCameraTuningValues(): TableCameraTuningValues {
  return {
    [TableCameraTuningKey.FieldOfViewDegrees]: 35.5,
    [TableCameraTuningKey.DistanceBehindSeat]: 2.45,
    [TableCameraTuningKey.HeightAboveFelt]: 5.35,
    [TableCameraTuningKey.LookDistanceTowardCenterFromSeat]: 2.45,
  };
}
