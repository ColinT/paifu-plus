export enum TableSeatHandGlobalTuningKey {
  RowOffsetAlongTowardSeat = 'rowOffsetAlongTowardSeat',
}

export enum TableSeatHandSeatTuningKey {
  AlongPlayerRight = 'alongPlayerRight',
  AlongTowardSeat = 'alongTowardSeat',
  FeltLocalYOffset = 'feltLocalYOffset',
  StandingPitchDegrees = 'standingPitchDegrees',
  YawOffsetFromDiscardPondDegrees = 'yawOffsetFromDiscardPondDegrees',
  RollDegrees = 'rollDegrees',
}

export type TableSeatHandSeatTuningPlacement = Record<TableSeatHandSeatTuningKey, number>;

export type TableSeatHandTuningValues = {
  readonly rowOffsetAlongTowardSeat: number;
  readonly seatPlacementByCompassIndex: readonly TableSeatHandSeatTuningPlacement[];
};

const COMPASS_SEAT_COUNT = 4;

/** Negative pulls the row toward the table center (just outside the wall). */
const DEFAULT_ROW_OFFSET_ALONG_TOWARD_SEAT = -0.3;

/** Local X pitch on the shared discard-pond mesh (-90° stands the thin edge; top face leaves the felt plane). */
export const DEFAULT_SEAT_HAND_STANDING_PITCH_DEGREES = -90;

/** Added to discard-pond tile yaw; 180° flips pond-facing-center to toward-seat. */
export const DEFAULT_SEAT_HAND_YAW_OFFSET_FROM_DISCARD_POND_DEGREES = 180;

export const DEFAULT_SEAT_HAND_ROLL_DEGREES = 0;

function createDefaultSeatPlacement(): TableSeatHandSeatTuningPlacement {
  return {
    [TableSeatHandSeatTuningKey.AlongPlayerRight]: 0,
    [TableSeatHandSeatTuningKey.AlongTowardSeat]: 0,
    [TableSeatHandSeatTuningKey.FeltLocalYOffset]: 0,
    [TableSeatHandSeatTuningKey.StandingPitchDegrees]: DEFAULT_SEAT_HAND_STANDING_PITCH_DEGREES,
    [TableSeatHandSeatTuningKey.YawOffsetFromDiscardPondDegrees]:
      DEFAULT_SEAT_HAND_YAW_OFFSET_FROM_DISCARD_POND_DEGREES,
    [TableSeatHandSeatTuningKey.RollDegrees]: DEFAULT_SEAT_HAND_ROLL_DEGREES,
  };
}

export function createDefaultTableSeatHandTuning(): TableSeatHandTuningValues {
  return {
    rowOffsetAlongTowardSeat: DEFAULT_ROW_OFFSET_ALONG_TOWARD_SEAT,
    seatPlacementByCompassIndex: Array.from({ length: COMPASS_SEAT_COUNT }, () =>
      createDefaultSeatPlacement(),
    ),
  };
}

let tableSeatHandTuningValues = createDefaultTableSeatHandTuning();

export function getTableSeatHandTuningValues(): TableSeatHandTuningValues {
  return {
    rowOffsetAlongTowardSeat: tableSeatHandTuningValues.rowOffsetAlongTowardSeat,
    seatPlacementByCompassIndex: tableSeatHandTuningValues.seatPlacementByCompassIndex.map(
      (placement) => ({ ...placement }),
    ),
  };
}

export function getTableSeatHandSeatTuningPlacement(
  compassSeatIndex: number,
): TableSeatHandSeatTuningPlacement {
  const placement = tableSeatHandTuningValues.seatPlacementByCompassIndex[compassSeatIndex];
  if (placement === undefined) {
    throw new Error(`Compass seat index ${compassSeatIndex} is out of range.`);
  }
  return { ...placement };
}

export function setTableSeatHandGlobalTuning(
  key: TableSeatHandGlobalTuningKey,
  value: number,
): void {
  if (key === TableSeatHandGlobalTuningKey.RowOffsetAlongTowardSeat) {
    tableSeatHandTuningValues = {
      ...tableSeatHandTuningValues,
      rowOffsetAlongTowardSeat: value,
    };
    return;
  }
  throw new Error(`Unhandled seat hand global tuning key ${key as string}.`);
}

export function setTableSeatHandSeatTuning(
  compassSeatIndex: number,
  key: TableSeatHandSeatTuningKey,
  value: number,
): void {
  const previous = getTableSeatHandSeatTuningPlacement(compassSeatIndex);
  const nextPlacement: TableSeatHandSeatTuningPlacement = { ...previous, [key]: value };
  const seatPlacementByCompassIndex = [...tableSeatHandTuningValues.seatPlacementByCompassIndex];
  seatPlacementByCompassIndex[compassSeatIndex] = nextPlacement;
  tableSeatHandTuningValues = {
    ...tableSeatHandTuningValues,
    seatPlacementByCompassIndex,
  };
}

export function resetTableSeatHandTuning(): void {
  tableSeatHandTuningValues = createDefaultTableSeatHandTuning();
}

/** @internal test helper */
export function replaceTableSeatHandTuningForTest(values: TableSeatHandTuningValues): void {
  tableSeatHandTuningValues = {
    rowOffsetAlongTowardSeat: values.rowOffsetAlongTowardSeat,
    seatPlacementByCompassIndex: values.seatPlacementByCompassIndex.map((placement) => ({
      ...placement,
    })),
  };
}
