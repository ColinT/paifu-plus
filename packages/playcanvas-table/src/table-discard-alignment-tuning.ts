import { OriginalSeat } from '@paifu/game-protocol';

/** Default gap from compass chamfer corner to discard pond anchor (world axes, via corner sign). */
export const DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET = 0.1;

/** Tsumogiri discard top face vs full hand-face emissive (cream sides ≈ 0.76). */
export const DEFAULT_DISCARD_TILE_TSUMOGIRI_FACE_EMISSIVE_GAIN = 0.85;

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
  readonly seatOffsets: Record<OriginalSeat, TableDiscardAlignmentSeatOffsets>;
};

function createZeroSeatOffsets(): TableDiscardAlignmentSeatOffsets {
  return {
    [TableDiscardAlignmentSeatOffsetKey.AlongPlayerRight]: 0,
    [TableDiscardAlignmentSeatOffsetKey.AlongTowardSeat]: 0,
  };
}

function createDefaultSeatOffsetsRecord(): Record<OriginalSeat, TableDiscardAlignmentSeatOffsets> {
  return {
    [OriginalSeat.East]: createZeroSeatOffsets(),
    [OriginalSeat.South]: createZeroSeatOffsets(),
    [OriginalSeat.West]: createZeroSeatOffsets(),
    [OriginalSeat.North]: createZeroSeatOffsets(),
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
  originalSeat: OriginalSeat,
): TableDiscardAlignmentSeatOffsets {
  const values = getTableDiscardAlignmentTuningValues();
  return values.seatOffsets[originalSeat];
}
