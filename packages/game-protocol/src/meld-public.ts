import { MeldKind } from './meld-kind.js';
import {
  parseNumberArrayOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';

/** Open meld on `match_snapshot` (tile taken from another seat's discard). */
export type OpenMeldPublic = {
  readonly kind: MeldKind.Chi | MeldKind.Pon | MeldKind.Daiminkan | MeldKind.Kakan;
  readonly tiles: readonly number[];
  readonly fromSeat: number;
};

/** Closed kan — no called discard. */
export type AnkanMeldPublic = {
  readonly kind: MeldKind.Ankan;
  readonly tiles: readonly number[];
};

export type MeldPublic = OpenMeldPublic | AnkanMeldPublic;

function rejectFieldIfPresent(
  record: Record<string, unknown>,
  field: string,
  context: string,
): void {
  if (record[field] !== undefined && record[field] !== null) {
    throw new Error(`meld.${field} must not be set when ${context}`);
  }
}

function requireFromSeat(record: Record<string, unknown>, kind: string, path: string): number {
  const fromSeat = record['fromSeat'];
  if (fromSeat === undefined || fromSeat === null) {
    throw new Error(`${path}.fromSeat is required when kind is "${kind}"`);
  }
  return parseNumberOrThrow(fromSeat, `${path}.fromSeat must be a number`);
}

export function parseMeldPublic(raw: unknown, path = 'meld'): MeldPublic {
  const meldRecord = parseRecordOrThrow(raw, `${path} must be an object`);
  const tiles = parseNumberArrayOrThrow(meldRecord['tiles'], `${path}.tiles`);
  const kind = parseStringFromEnumOrThrow(
    meldRecord['kind'],
    MeldKind,
    `${path}.kind must be one of: ${stringEnumAllowedList(MeldKind)}`,
  );

  switch (kind) {
    case MeldKind.Ankan:
      rejectFieldIfPresent(meldRecord, 'fromSeat', `kind is "${kind}"`);
      return { kind, tiles };
    case MeldKind.Chi:
    case MeldKind.Pon:
    case MeldKind.Daiminkan:
    case MeldKind.Kakan:
      return { kind, tiles, fromSeat: requireFromSeat(meldRecord, kind, path) };
  }
}

export function parseMeldPublicArray(raw: unknown, path = 'melds'): readonly MeldPublic[] {
  if (!Array.isArray(raw)) throw new Error(`${path} must be an array`);
  return raw.map((entry, index) => parseMeldPublic(entry, `${path}[${index}]`));
}
