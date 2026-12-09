/** Default gap from compass chamfer corner to discard pond anchor (world axes, via corner sign). */
export const DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET = 0.1;

/** Tsumogiri discard top face vs full hand-face emissive (cream sides ≈ 0.76). */
export const DEFAULT_DISCARD_TILE_TSUMOGIRI_FACE_EMISSIVE_GAIN = 0.85;

export enum TableDiscardAlignmentSeatIndex {
  East = 'east',
  South = 'south',
  West = 'west',
  North = 'north',
}

/** Index by raw compass seat index (0=East, 1=South, 2=West, 3=North). */
const TABLE_DISCARD_ALIGNMENT_SEAT_INDICES_IN_COMPASS_ORDER: readonly TableDiscardAlignmentSeatIndex[] =
  [
    TableDiscardAlignmentSeatIndex.East,
    TableDiscardAlignmentSeatIndex.South,
    TableDiscardAlignmentSeatIndex.West,
    TableDiscardAlignmentSeatIndex.North,
  ];

function getTableDiscardAlignmentSeatIndexForCompassSeatIndex(
  compassSeatIndex: number,
): TableDiscardAlignmentSeatIndex {
  const seatIndex = TABLE_DISCARD_ALIGNMENT_SEAT_INDICES_IN_COMPASS_ORDER[compassSeatIndex];
  if (seatIndex === undefined) {
    throw new Error(`Compass seat index ${compassSeatIndex} is out of range.`);
  }
  return seatIndex;
}

export enum TableDiscardAlignmentSeatOffsetKey {
  AlongPlayerRight = 'alongPlayerRight',
  AlongTowardSeat = 'alongTowardSeat',
}

export type TableDiscardAlignmentSeatOffsets = Record<TableDiscardAlignmentSeatOffsetKey, number>;

export type TableDiscardAlignmentTuningValues = {
  readonly gapAlongCornerSignX: number;
  readonly gapAlongCornerSignZ: number;
  readonly tsumogiriFaceEmissiveGain: number;
  readonly discardColumnGap: number;
  readonly discardRowGap: number;
  readonly seatOffsets: Record<TableDiscardAlignmentSeatIndex, TableDiscardAlignmentSeatOffsets>;
};

function createZeroSeatOffsets(): TableDiscardAlignmentSeatOffsets {
  return {
    [TableDiscardAlignmentSeatOffsetKey.AlongPlayerRight]: 0,
    [TableDiscardAlignmentSeatOffsetKey.AlongTowardSeat]: 0,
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

export function getTableDiscardAlignmentTuningValues(): TableDiscardAlignmentTuningValues {
  return createDefaultTableDiscardAlignmentTuning();
}

export function getTableDiscardAlignmentSeatOffsetsForSeat(
  compassSeatIndex: number,
): TableDiscardAlignmentSeatOffsets {
  const values = getTableDiscardAlignmentTuningValues();
  const seatIndex = getTableDiscardAlignmentSeatIndexForCompassSeatIndex(compassSeatIndex);
  return values.seatOffsets[seatIndex];
}
