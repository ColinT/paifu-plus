import { MeldKind } from './meld-kind.js';
import {
  parseNumberArrayOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';

/** Open meld (tile taken from another seat's discard). */
export type OpenMeld = {
  readonly kind: MeldKind.Chi | MeldKind.Pon | MeldKind.Daiminkan | MeldKind.Kakan;
  readonly tiles: readonly number[];
  readonly fromSeat: number;
};

/** Closed kan — no called discard. */
export type AnkanMeld = {
  readonly kind: MeldKind.Ankan;
  readonly tiles: readonly number[];
};

export type Meld = OpenMeld | AnkanMeld;

/** Full error strings for one meld object (caller / domain parser owns the text). */
export type ParseMeldErrorMessages = {
  readonly notObject: string;
  readonly tilesNotArray: string;
  readonly tileElementNotNumber: (tileIndex: number) => string;
  readonly kindInvalid: string;
  readonly fromSeatRequired: string;
  readonly fromSeatNotNumber: string;
  readonly fromSeatMustNotBeSet: string;
};

function parseMeld(raw: unknown, errorMessages: ParseMeldErrorMessages): Meld {
  const meldRecord = parseRecordOrThrow(raw, errorMessages.notObject);
  const tiles = parseNumberArrayOrThrowWithMessages(
    meldRecord['tiles'],
    errorMessages.tilesNotArray,
    errorMessages.tileElementNotNumber,
  );
  const kind = parseStringFromEnumOrThrow(meldRecord['kind'], MeldKind, errorMessages.kindInvalid);

  switch (kind) {
    case MeldKind.Ankan:
      if (meldRecord['fromSeat'] !== undefined && meldRecord['fromSeat'] !== null) {
        throw new Error(errorMessages.fromSeatMustNotBeSet);
      }
      return { kind, tiles };
    case MeldKind.Chi:
    case MeldKind.Pon:
    case MeldKind.Daiminkan:
    case MeldKind.Kakan:
      return { kind, tiles, fromSeat: requireFromSeat(meldRecord, errorMessages) };
  }
}

function requireFromSeat(
  record: Record<string, unknown>,
  errorMessages: ParseMeldErrorMessages,
): number {
  const fromSeat = record['fromSeat'];
  if (fromSeat === undefined || fromSeat === null) {
    throw new Error(errorMessages.fromSeatRequired);
  }
  return parseNumberOrThrow(fromSeat, errorMessages.fromSeatNotNumber);
}

function parseNumberArrayOrThrowWithMessages(
  value: unknown,
  notArrayErrorMessage: string,
  elementNotNumberErrorMessage: (index: number) => string,
): number[] {
  if (!Array.isArray(value)) {
    throw new Error(notArrayErrorMessage);
  }
  return value.map((element, index) =>
    parseNumberOrThrow(element, elementNotNumberErrorMessage(index)),
  );
}

export function parseMelds(
  raw: unknown,
  notArrayErrorMessage: string,
  meldErrorMessages: (meldIndex: number) => ParseMeldErrorMessages,
): readonly Meld[] {
  if (!Array.isArray(raw)) {
    throw new Error(notArrayErrorMessage);
  }
  return raw.map((entry, index) => parseMeld(entry, meldErrorMessages(index)));
}
