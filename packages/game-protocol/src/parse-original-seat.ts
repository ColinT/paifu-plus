import { parseStringFromEnumOrThrow } from '@paifu/parse';
import { OriginalSeat } from './original-seat.js';

/** `errorMessage` is shown verbatim when the value is not a valid {@link OriginalSeat}. */
export function parseOriginalSeat(raw: unknown, errorMessage: string): OriginalSeat {
  return parseStringFromEnumOrThrow(raw, OriginalSeat, errorMessage);
}
