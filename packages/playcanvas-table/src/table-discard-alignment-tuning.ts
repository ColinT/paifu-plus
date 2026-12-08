/** Default gap from compass chamfer corner to discard pond anchor (world axes, via corner sign). */
export const DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET = 0.1;

/** Tsumogiri discard top face vs full hand-face emissive (cream sides ≈ 0.76). */
export const DEFAULT_DISCARD_TILE_TSUMOGIRI_FACE_EMISSIVE_GAIN = 0.85;

export enum TableDiscardAlignmentSeatIndex {
  East = 0,
  South = 1,
  West = 2,
  North = 3,
}

export type TableDiscardAlignmentSeatOffsetKey = 'alongPlayerRight' | 'alongTowardSeat';

export type TableDiscardAlignmentSeatOffsets = Record<TableDiscardAlignmentSeatOffsetKey, number>;

export type TableDiscardAlignmentGlobalKey =
  | 'gapAlongCornerSignX'
  | 'gapAlongCornerSignZ'
  | 'tsumogiriFaceEmissiveGain'
  | 'discardColumnGap'
  | 'discardRowGap';

export type TableDiscardAlignmentTuningValues = {
  readonly gapAlongCornerSignX: number;
  readonly gapAlongCornerSignZ: number;
  readonly tsumogiriFaceEmissiveGain: number;
  readonly discardColumnGap: number;
  readonly discardRowGap: number;
  readonly seatOffsets: Record<TableDiscardAlignmentSeatIndex, TableDiscardAlignmentSeatOffsets>;
};

export type TableDiscardAlignmentGlobalFieldMeta = {
  readonly key: TableDiscardAlignmentGlobalKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
};

export type TableDiscardAlignmentSeatFieldMeta = {
  readonly key: TableDiscardAlignmentSeatOffsetKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
};

export const TABLE_DISCARD_ALIGNMENT_GLOBAL_FIELDS: readonly TableDiscardAlignmentGlobalFieldMeta[] =
  [
    {
      key: 'gapAlongCornerSignX',
      label: 'Gap beyond chamfer (corner sign × world X)',
      min: -0.25,
      max: 0.35,
      step: 0.005,
    },
    {
      key: 'gapAlongCornerSignZ',
      label: 'Gap beyond chamfer (corner sign × world Z)',
      min: -0.25,
      max: 0.35,
      step: 0.005,
    },
    {
      key: 'tsumogiriFaceEmissiveGain',
      label: 'Tsumogiri discard face emissive gain',
      min: 0.72,
      max: 1,
      step: 0.01,
    },
    {
      key: 'discardColumnGap',
      label: 'Extra gap between discard columns (world)',
      min: -0.04,
      max: 0.2,
      step: 0.002,
    },
    {
      key: 'discardRowGap',
      label: 'Extra gap between discard rows (world)',
      min: -0.04,
      max: 0.2,
      step: 0.002,
    },
  ];

export const TABLE_DISCARD_ALIGNMENT_SEAT_OFFSET_FIELDS: readonly TableDiscardAlignmentSeatFieldMeta[] =
  [
    {
      key: 'alongPlayerRight',
      label: 'Seat offset along row (player right)',
      min: -0.35,
      max: 0.35,
      step: 0.005,
    },
    {
      key: 'alongTowardSeat',
      label: 'Seat offset toward seat (bottom edge)',
      min: -0.35,
      max: 0.35,
      step: 0.005,
    },
  ];

export const TABLE_DISCARD_ALIGNMENT_SEAT_LABELS: Record<TableDiscardAlignmentSeatIndex, string> = {
  [TableDiscardAlignmentSeatIndex.East]: 'East',
  [TableDiscardAlignmentSeatIndex.South]: 'South',
  [TableDiscardAlignmentSeatIndex.West]: 'West',
  [TableDiscardAlignmentSeatIndex.North]: 'North',
};

const TABLE_DISCARD_ALIGNMENT_SEATS_IN_ORDER: readonly TableDiscardAlignmentSeatIndex[] = [
  TableDiscardAlignmentSeatIndex.East,
  TableDiscardAlignmentSeatIndex.South,
  TableDiscardAlignmentSeatIndex.West,
  TableDiscardAlignmentSeatIndex.North,
];

function createZeroSeatOffsets(): TableDiscardAlignmentSeatOffsets {
  return {
    alongPlayerRight: 0,
    alongTowardSeat: 0,
  };
}

function createDefaultSeatOffsetsRecord(): Record<
  TableDiscardAlignmentSeatIndex,
  TableDiscardAlignmentSeatOffsets
> {
  return {
    [TableDiscardAlignmentSeatIndex.East]: createZeroSeatOffsets(),
    [TableDiscardAlignmentSeatIndex.South]: createZeroSeatOffsets(),
    [TableDiscardAlignmentSeatIndex.West]: createZeroSeatOffsets(),
    [TableDiscardAlignmentSeatIndex.North]: createZeroSeatOffsets(),
  };
}

export function createDefaultTableDiscardAlignmentTuning(): TableDiscardAlignmentTuningValues {
  return {
    gapAlongCornerSignX: DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET,
    gapAlongCornerSignZ: DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET,
    tsumogiriFaceEmissiveGain: DEFAULT_DISCARD_TILE_TSUMOGIRI_FACE_EMISSIVE_GAIN,
    discardColumnGap: 0.006,
    discardRowGap: 0.006,
    seatOffsets: createDefaultSeatOffsetsRecord(),
  };
}

export type TableDiscardAlignmentTuningController = {
  readonly getValues: () => TableDiscardAlignmentTuningValues;
  readonly setGlobalValue: (key: TableDiscardAlignmentGlobalKey, value: number) => void;
  readonly setSeatOffsetValue: (
    seatIndex: TableDiscardAlignmentSeatIndex,
    key: TableDiscardAlignmentSeatOffsetKey,
    value: number,
  ) => void;
  readonly subscribe: (listener: () => void) => () => void;
};

type MutableTableDiscardAlignmentTuningValues = {
  gapAlongCornerSignX: number;
  gapAlongCornerSignZ: number;
  tsumogiriFaceEmissiveGain: number;
  discardColumnGap: number;
  discardRowGap: number;
  seatOffsets: Record<TableDiscardAlignmentSeatIndex, TableDiscardAlignmentSeatOffsets>;
};

export function createTableDiscardAlignmentTuningController(
  initialValues: TableDiscardAlignmentTuningValues = createDefaultTableDiscardAlignmentTuning(),
): TableDiscardAlignmentTuningController {
  const values: MutableTableDiscardAlignmentTuningValues = {
    gapAlongCornerSignX: initialValues.gapAlongCornerSignX,
    gapAlongCornerSignZ: initialValues.gapAlongCornerSignZ,
    tsumogiriFaceEmissiveGain: initialValues.tsumogiriFaceEmissiveGain,
    discardColumnGap: initialValues.discardColumnGap,
    discardRowGap: initialValues.discardRowGap,
    seatOffsets: createDefaultSeatOffsetsRecord(),
  };
  for (const seat of TABLE_DISCARD_ALIGNMENT_SEATS_IN_ORDER) {
    const source = initialValues.seatOffsets[seat];
    values.seatOffsets[seat] = {
      alongPlayerRight: source.alongPlayerRight,
      alongTowardSeat: source.alongTowardSeat,
    };
  }
  const listeners = new Set<() => void>();

  const notify = (): void => {
    for (const listener of listeners) {
      listener();
    }
  };

  return {
    getValues: (): TableDiscardAlignmentTuningValues => {
      const seatOffsets = createDefaultSeatOffsetsRecord();
      for (const seat of TABLE_DISCARD_ALIGNMENT_SEATS_IN_ORDER) {
        seatOffsets[seat] = { ...values.seatOffsets[seat] };
      }
      return {
        gapAlongCornerSignX: values.gapAlongCornerSignX,
        gapAlongCornerSignZ: values.gapAlongCornerSignZ,
        tsumogiriFaceEmissiveGain: values.tsumogiriFaceEmissiveGain,
        discardColumnGap: values.discardColumnGap,
        discardRowGap: values.discardRowGap,
        seatOffsets,
      };
    },
    setGlobalValue: (key, value) => {
      values[key] = value;
      notify();
    },
    setSeatOffsetValue: (seatIndex, key, value) => {
      values.seatOffsets[seatIndex][key] = value;
      notify();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

let boundDiscardAlignmentTuningController: TableDiscardAlignmentTuningController | undefined;

export function bindTableDiscardAlignmentTuningController(
  controller: TableDiscardAlignmentTuningController,
): void {
  boundDiscardAlignmentTuningController = controller;
}

export function getTableDiscardAlignmentTuningValues(): TableDiscardAlignmentTuningValues {
  if (boundDiscardAlignmentTuningController === undefined) {
    return createDefaultTableDiscardAlignmentTuning();
  }
  return boundDiscardAlignmentTuningController.getValues();
}

export function getTableDiscardAlignmentSeatOffsetsForSeat(
  seatIndex: number,
): TableDiscardAlignmentSeatOffsets {
  const values = getTableDiscardAlignmentTuningValues();
  if (seatIndex === TableDiscardAlignmentSeatIndex.South) {
    return values.seatOffsets[TableDiscardAlignmentSeatIndex.South];
  }
  if (seatIndex === TableDiscardAlignmentSeatIndex.West) {
    return values.seatOffsets[TableDiscardAlignmentSeatIndex.West];
  }
  if (seatIndex === TableDiscardAlignmentSeatIndex.North) {
    return values.seatOffsets[TableDiscardAlignmentSeatIndex.North];
  }
  return values.seatOffsets[TableDiscardAlignmentSeatIndex.East];
}
