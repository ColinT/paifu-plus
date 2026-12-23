import { parseBooleanOrThrow, parseRecordOrThrow, stringEnumAllowedList } from '@paifu/parse';
import { OriginalSeat } from './original-seat.js';
import { parseHandEndPayments, type HandEndPayment } from './parse-hand-end-payment.js';
import { parseOriginalSeat } from './parse-original-seat.js';

export type MatchSnapshotHandEndReview = {
  readonly isMatchEnded: boolean;
  readonly matchEndPayments: readonly HandEndPayment[];
  readonly dismissedOriginalSeats: readonly OriginalSeat[];
};

export function parseMatchSnapshotHandEndReview(raw: unknown): MatchSnapshotHandEndReview {
  const record = parseRecordOrThrow(raw, 'snapshot.handEndReview must be an object');
  const dismissedRaw = record['dismissedOriginalSeats'];
  if (!Array.isArray(dismissedRaw)) {
    throw new Error('snapshot.handEndReview.dismissedOriginalSeats must be an array');
  }
  const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
  return {
    isMatchEnded: parseBooleanOrThrow(
      record['isMatchEnded'],
      'snapshot.handEndReview.isMatchEnded must be a boolean',
    ),
    matchEndPayments: parseHandEndPayments(record['matchEndPayments'] ?? []),
    dismissedOriginalSeats: dismissedRaw.map((seat, index) =>
      parseOriginalSeat(
        seat,
        `snapshot.handEndReview.dismissedOriginalSeats[${index}] must be one of: ${originalSeatsAllowed}`,
      ),
    ),
  };
}
