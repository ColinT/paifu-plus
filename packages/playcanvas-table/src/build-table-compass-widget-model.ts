import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat, type Wind } from '@paifu/game-protocol';
import {
  TableCompassWidgetSlot,
  getTableCompassWidgetSlotsInOrder,
} from './table-compass-widget-slot.js';
import type { TableCompassCenter, TableDiceRoll, TableSeatView } from './table-view-model.js';

export type TableCompassWidgetSeatSlot = {
  readonly seatWind: Wind;
  readonly score: number;
  readonly isDealer: boolean;
  readonly isRiichi: boolean;
  readonly isOccupied: boolean;
  readonly isSelf: boolean;
};

export type TableCompassWidgetModel = {
  readonly roundTitle: string;
  readonly wallRemaining: number;
  readonly riichiSticks: number;
  readonly diceRoll: TableDiceRoll;
  readonly slots: Readonly<Record<TableCompassWidgetSlot, TableCompassWidgetSeatSlot>>;
};

const VIEWER_SLOT_OFFSET_FROM_SELF: Readonly<Record<TableCompassWidgetSlot, number>> = {
  [TableCompassWidgetSlot.Bottom]: 0,
  [TableCompassWidgetSlot.Right]: 1,
  [TableCompassWidgetSlot.Top]: 2,
  [TableCompassWidgetSlot.Left]: 3,
};

function getSelfCompassSeatOrdinal(selfOriginalSeat: OriginalSeat | null): number {
  if (selfOriginalSeat === null) {
    return 0;
  }
  const ordinal = ORIGINAL_SEATS_COMPASS_ORDER.indexOf(selfOriginalSeat);
  if (ordinal < 0) {
    return 0;
  }
  return ordinal;
}

export function buildTableCompassWidgetModel(
  selfOriginalSeat: OriginalSeat | null,
  compassCenter: TableCompassCenter,
  seats: readonly TableSeatView[],
): TableCompassWidgetModel {
  const selfOrdinal = getSelfCompassSeatOrdinal(selfOriginalSeat);
  const slots = {} as Record<TableCompassWidgetSlot, TableCompassWidgetSeatSlot>;
  for (const slot of getTableCompassWidgetSlotsInOrder()) {
    const seatIndex = (selfOrdinal + VIEWER_SLOT_OFFSET_FROM_SELF[slot]) % 4;
    const seat = seats[seatIndex];
    if (seat === undefined) {
      throw new Error(`Compass seat index ${seatIndex} is missing from table seats.`);
    }
    slots[slot] = {
      seatWind: seat.seatWind,
      score: seat.score,
      isDealer: seat.isDealer,
      isRiichi: seat.isRiichi,
      isOccupied: seat.isOccupied,
      isSelf: selfOriginalSeat !== null && seat.originalSeat === selfOriginalSeat,
    };
  }
  return {
    roundTitle: compassCenter.roundTitle,
    wallRemaining: compassCenter.wallRemaining,
    riichiSticks: compassCenter.riichiSticks,
    diceRoll: compassCenter.diceRoll,
    slots,
  };
}
