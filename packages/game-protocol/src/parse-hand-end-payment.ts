import { parseNumberOrThrow, parseRecordOrThrow, parseStringFromEnumOrThrow } from '@paifu/parse';
import { HandEndPaymentKind } from './hand-end-payment-kind.js';
import { HandEndPaymentParticipant } from './hand-end-payment-participant.js';
import { OriginalSeat } from './original-seat.js';
import { parseOriginalSeat } from './parse-original-seat.js';

export type HandEndPaymentParty = OriginalSeat | HandEndPaymentParticipant;

export type HandEndPayment = {
  readonly kind: HandEndPaymentKind;
  readonly from: HandEndPaymentParty;
  readonly to: HandEndPaymentParty;
  readonly points: number;
};

function parseHandEndPaymentParty(raw: unknown, errorPrefix: string): HandEndPaymentParty {
  if (raw === HandEndPaymentParticipant.Bank) {
    return HandEndPaymentParticipant.Bank;
  }
  return parseOriginalSeat(
    raw,
    `${errorPrefix} must be "${HandEndPaymentParticipant.Bank}" or one of east, south, west, north`,
  );
}

export function parseHandEndPayment(raw: unknown, index: number): HandEndPayment {
  const record = parseRecordOrThrow(raw, `handEnd.payments[${index}] must be an object`);
  return {
    kind: parseStringFromEnumOrThrow(
      record['kind'],
      HandEndPaymentKind,
      `handEnd.payments[${index}].kind must be a hand end payment kind`,
    ),
    from: parseHandEndPaymentParty(record['from'], `handEnd.payments[${index}].from`),
    to: parseHandEndPaymentParty(record['to'], `handEnd.payments[${index}].to`),
    points: parseNumberOrThrow(
      record['points'],
      `handEnd.payments[${index}].points must be a number`,
    ),
  };
}

export function parseHandEndPayments(raw: unknown): HandEndPayment[] {
  if (!Array.isArray(raw)) {
    throw new Error('handEnd.payments must be an array');
  }
  return raw.map((entry, index) => parseHandEndPayment(entry, index));
}
