import { Wind } from './wind.js';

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

export function getWindForCompassSeatIndex(seatIndex: number): Wind | undefined {
  return WINDS_IN_COMPASS_SEAT_ORDER[seatIndex];
}

export function getWindDisplayLabel(wind: Wind): string {
  return WIND_DISPLAY_LABEL[wind];
}

export function getWindDisplayLabelForCompassSeatIndex(seatIndex: number): string {
  const wind = getWindForCompassSeatIndex(seatIndex);
  if (wind === undefined) {
    throw new Error(`compass seat index out of range: ${seatIndex}`);
  }
  return getWindDisplayLabel(wind);
}
