import { parseStringFromEnumOrThrow, stringEnumAllowedList } from '@paifu/parse';
import { OriginalSeat } from './original-seat.js';

export function parseOriginalSeat(raw: unknown, path: string): OriginalSeat {
  return parseStringFromEnumOrThrow(
    raw,
    OriginalSeat,
    `${path} must be one of: ${stringEnumAllowedList(OriginalSeat)}`,
  );
}
