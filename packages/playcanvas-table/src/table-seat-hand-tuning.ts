export enum TableSeatHandGlobalTuningKey {
  RowOffsetAlongTowardSeat = 'rowOffsetAlongTowardSeat',
}

export enum TableSeatHandSeatTuningKey {
  AlongPlayerRight = 'alongPlayerRight',
  AlongTowardSeat = 'alongTowardSeat',
  PitchDegrees = 'pitchDegrees',
  YawDegrees = 'yawDegrees',
  RollDegrees = 'rollDegrees',
}

export type TableSeatHandSeatTuningPlacement = Record<TableSeatHandSeatTuningKey, number>;

export type TableSeatHandTuningValues = {
  readonly rowOffsetAlongTowardSeat: number;
  readonly seatPlacementByCompassIndex: readonly TableSeatHandSeatTuningPlacement[];
};

const COMPASS_SEAT_COUNT = 4;

/** Negative pulls the row toward the table center (just outside the wall). */
const DEFAULT_ROW_OFFSET_ALONG_TOWARD_SEAT = -0.58;

function createZeroSeatPlacement(): TableSeatHandSeatTuningPlacement {
  return {
    [TableSeatHandSeatTuningKey.AlongPlayerRight]: 0,
    [TableSeatHandSeatTuningKey.AlongTowardSeat]: 0,
    [TableSeatHandSeatTuningKey.PitchDegrees]: 0,
    [TableSeatHandSeatTuningKey.YawDegrees]: 0,
    [TableSeatHandSeatTuningKey.RollDegrees]: 0,
  };
}

export function createDefaultTableSeatHandTuning(): TableSeatHandTuningValues {
  return {
    rowOffsetAlongTowardSeat: DEFAULT_ROW_OFFSET_ALONG_TOWARD_SEAT,
    seatPlacementByCompassIndex: Array.from({ length: COMPASS_SEAT_COUNT }, () =>
      createZeroSeatPlacement(),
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

export enum TableSeatHandTuningSliderScope {
  Global = 'global',
  Seat = 'seat',
}

export type TableSeatHandTuningSliderSpec = {
  readonly scope: TableSeatHandTuningSliderScope;
  readonly globalKey?: TableSeatHandGlobalTuningKey;
  readonly seatKey?: TableSeatHandSeatTuningKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
};

export function getTableSeatHandTuningSliderSpecs(): readonly TableSeatHandTuningSliderSpec[] {
  return [
    {
      scope: TableSeatHandTuningSliderScope.Global,
      globalKey: TableSeatHandGlobalTuningKey.RowOffsetAlongTowardSeat,
      label: 'Row offset along toward seat (negative = toward wall)',
      min: -1.2,
      max: 0.6,
      step: 0.01,
    },
    {
      scope: TableSeatHandTuningSliderScope.Seat,
      seatKey: TableSeatHandSeatTuningKey.AlongPlayerRight,
      label: 'Along player right',
      min: -0.8,
      max: 0.8,
      step: 0.01,
    },
    {
      scope: TableSeatHandTuningSliderScope.Seat,
      seatKey: TableSeatHandSeatTuningKey.AlongTowardSeat,
      label: 'Along toward seat',
      min: -0.8,
      max: 0.8,
      step: 0.01,
    },
    {
      scope: TableSeatHandTuningSliderScope.Seat,
      seatKey: TableSeatHandSeatTuningKey.PitchDegrees,
      label: 'Pitch offset (degrees)',
      min: -45,
      max: 45,
      step: 0.5,
    },
    {
      scope: TableSeatHandTuningSliderScope.Seat,
      seatKey: TableSeatHandSeatTuningKey.YawDegrees,
      label: 'Yaw offset (degrees)',
      min: -45,
      max: 45,
      step: 0.5,
    },
    {
      scope: TableSeatHandTuningSliderScope.Seat,
      seatKey: TableSeatHandSeatTuningKey.RollDegrees,
      label: 'Roll offset (degrees)',
      min: -45,
      max: 45,
      step: 0.5,
    },
  ];
}

export function getTableSeatHandTuningSliderValue(
  spec: TableSeatHandTuningSliderSpec,
  compassSeatIndex: number,
): number {
  const values = getTableSeatHandTuningValues();
  if (spec.scope === TableSeatHandTuningSliderScope.Global && spec.globalKey !== undefined) {
    if (spec.globalKey === TableSeatHandGlobalTuningKey.RowOffsetAlongTowardSeat) {
      return values.rowOffsetAlongTowardSeat;
    }
    throw new Error(`Unhandled global tuning slider key ${spec.globalKey as string}.`);
  }
  if (spec.scope === TableSeatHandTuningSliderScope.Seat && spec.seatKey !== undefined) {
    const placement = values.seatPlacementByCompassIndex[compassSeatIndex];
    if (placement === undefined) {
      throw new Error(`Compass seat index ${compassSeatIndex} is out of range.`);
    }
    return placement[spec.seatKey];
  }
  throw new Error('Seat hand tuning slider spec is missing globalKey or seatKey.');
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
