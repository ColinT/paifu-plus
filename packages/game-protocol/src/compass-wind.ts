import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat } from './original-seat.js';
import { Wind } from './wind.js';

const YONMA_COMPASS_SEAT_COUNT = ORIGINAL_SEATS_COMPASS_ORDER.length;

/** Fixed compass chair order for wire seat indices 0–3 (east → south → west → north). */
export const WINDS_IN_COMPASS_SEAT_ORDER: readonly Wind[] = [
  Wind.East,
  Wind.South,
  Wind.West,
  Wind.North,
];

const WIND_DISPLAY_LABEL: Readonly<Record<Wind, string>> = {
  [Wind.East]: 'East',
  [Wind.South]: 'South',
  [Wind.West]: 'West',
  [Wind.North]: 'North',
};

const WIND_COMPASS_LETTER: Readonly<Record<Wind, string>> = {
  [Wind.East]: 'E',
  [Wind.South]: 'S',
  [Wind.West]: 'W',
  [Wind.North]: 'N',
};

export function getWindForCompassSeatIndex(seatIndex: number): Wind | undefined {
  return WINDS_IN_COMPASS_SEAT_ORDER[seatIndex];
}

export function getWindDisplayLabel(wind: Wind): string {
  return WIND_DISPLAY_LABEL[wind];
}

export function getWindCompassLetter(wind: Wind): string {
  return WIND_COMPASS_LETTER[wind];
}

export function getWindDisplayLabelForCompassSeatIndex(seatIndex: number): string {
  const wind = getWindForCompassSeatIndex(seatIndex);
  if (wind === undefined) {
    throw new Error(`compass seat index out of range: ${seatIndex}`);
  }
  return getWindDisplayLabel(wind);
}

function getOriginalSeatOrdinal(originalSeat: OriginalSeat): number {
  const ordinal = ORIGINAL_SEATS_COMPASS_ORDER.indexOf(originalSeat);
  if (ordinal < 0) {
    throw new Error(`unknown original seat: ${String(originalSeat)}`);
  }
  return ordinal;
}

/** Table round wind (bakaze) from kyoku `round` index. */
export function getRoundWindForRoundIndex(round: number): Wind {
  const index =
    ((round % YONMA_COMPASS_SEAT_COUNT) + YONMA_COMPASS_SEAT_COUNT) % YONMA_COMPASS_SEAT_COUNT;
  return WINDS_IN_COMPASS_SEAT_ORDER[index]!;
}

/** Seat wind (jikaze) for a fixed compass chair given who is dealer this kyoku. */
export function getSeatWindForOriginalSeat(
  originalSeat: OriginalSeat,
  dealerOriginalSeat: OriginalSeat,
): Wind {
  const dealerOrdinal = getOriginalSeatOrdinal(dealerOriginalSeat);
  const seatOrdinal = getOriginalSeatOrdinal(originalSeat);
  const turnOrderIndex =
    (seatOrdinal - dealerOrdinal + YONMA_COMPASS_SEAT_COUNT) % YONMA_COMPASS_SEAT_COUNT;
  return WINDS_IN_COMPASS_SEAT_ORDER[turnOrderIndex]!;
}

/** Dealer hand index within the current round wind (1–4), for table compass titles. */
export function getRoundHandDisplayNumber(round: number, dealerOriginalSeat: OriginalSeat): number {
  const roundWindOrdinal =
    ((round % YONMA_COMPASS_SEAT_COUNT) + YONMA_COMPASS_SEAT_COUNT) % YONMA_COMPASS_SEAT_COUNT;
  const dealerOrdinal = getOriginalSeatOrdinal(dealerOriginalSeat);
  return (
    ((dealerOrdinal - roundWindOrdinal + YONMA_COMPASS_SEAT_COUNT) % YONMA_COMPASS_SEAT_COUNT) + 1
  );
}
