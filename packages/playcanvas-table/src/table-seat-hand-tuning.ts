import { OriginalSeat } from '@paifu/game-protocol';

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
  readonly seatPlacementByOriginalSeat: Record<OriginalSeat, TableSeatHandSeatTuningPlacement>;
};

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

function createDefaultSeatPlacementRecord(): Record<
  OriginalSeat,
  TableSeatHandSeatTuningPlacement
> {
  return {
    [OriginalSeat.East]: createDefaultSeatPlacement(),
    [OriginalSeat.South]: createDefaultSeatPlacement(),
    [OriginalSeat.West]: createDefaultSeatPlacement(),
    [OriginalSeat.North]: createDefaultSeatPlacement(),
  };
}

export function createDefaultTableSeatHandTuning(): TableSeatHandTuningValues {
  return {
    rowOffsetAlongTowardSeat: DEFAULT_ROW_OFFSET_ALONG_TOWARD_SEAT,
    seatPlacementByOriginalSeat: createDefaultSeatPlacementRecord(),
  };
}

let tableSeatHandTuningValues = createDefaultTableSeatHandTuning();

function cloneSeatPlacementRecord(
  seatPlacementByOriginalSeat: Record<OriginalSeat, TableSeatHandSeatTuningPlacement>,
): Record<OriginalSeat, TableSeatHandSeatTuningPlacement> {
  return {
    [OriginalSeat.East]: { ...seatPlacementByOriginalSeat[OriginalSeat.East] },
    [OriginalSeat.South]: { ...seatPlacementByOriginalSeat[OriginalSeat.South] },
    [OriginalSeat.West]: { ...seatPlacementByOriginalSeat[OriginalSeat.West] },
    [OriginalSeat.North]: { ...seatPlacementByOriginalSeat[OriginalSeat.North] },
  };
}

export function getTableSeatHandTuningValues(): TableSeatHandTuningValues {
  return {
    rowOffsetAlongTowardSeat: tableSeatHandTuningValues.rowOffsetAlongTowardSeat,
    seatPlacementByOriginalSeat: cloneSeatPlacementRecord(
      tableSeatHandTuningValues.seatPlacementByOriginalSeat,
    ),
  };
}

export function getTableSeatHandSeatTuningPlacement(
  originalSeat: OriginalSeat,
): TableSeatHandSeatTuningPlacement {
  return { ...tableSeatHandTuningValues.seatPlacementByOriginalSeat[originalSeat] };
}

/** @internal test helper */
export function replaceTableSeatHandTuningForTest(values: TableSeatHandTuningValues): void {
  tableSeatHandTuningValues = {
    rowOffsetAlongTowardSeat: values.rowOffsetAlongTowardSeat,
    seatPlacementByOriginalSeat: cloneSeatPlacementRecord(values.seatPlacementByOriginalSeat),
  };
}
