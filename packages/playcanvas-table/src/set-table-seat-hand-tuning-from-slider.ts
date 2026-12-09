import {
  setTableSeatHandGlobalTuning,
  setTableSeatHandSeatTuning,
  type TableSeatHandTuningSliderSpec,
  TableSeatHandTuningSliderScope,
} from './table-seat-hand-tuning.js';

export function setTableSeatHandTuningFromSlider(
  spec: TableSeatHandTuningSliderSpec,
  compassSeatIndex: number,
  value: number,
): void {
  if (spec.scope === TableSeatHandTuningSliderScope.Global && spec.globalKey !== undefined) {
    setTableSeatHandGlobalTuning(spec.globalKey, value);
    return;
  }
  if (spec.scope === TableSeatHandTuningSliderScope.Seat && spec.seatKey !== undefined) {
    setTableSeatHandSeatTuning(compassSeatIndex, spec.seatKey, value);
    return;
  }
  throw new Error('Seat hand tuning slider spec is missing globalKey or seatKey.');
}
