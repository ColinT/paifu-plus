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
