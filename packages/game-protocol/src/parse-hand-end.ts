import { TileId } from '@paifu/tiles';
import { HandEndKind } from './hand-end-kind.js';
import { Yaku } from './yaku.js';
import {
  parseNumberArrayOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { parseHandEndPayments, type HandEndPayment } from './parse-hand-end-payment.js';
import { parseOriginalSeat } from './parse-original-seat.js';
import { OriginalSeat } from './original-seat.js';
import {
  parseWireTileId,
  parseWireTileIdInCatalog,
  type TileCatalogMembership,
} from './parse-tile-id.js';
import {
  parseHandEndWinRevealsInCatalog,
  type HandEndWinReveal,
} from './parse-hand-end-win-reveal.js';

export type { HandEndWinReveal } from './parse-hand-end-win-reveal.js';

export type HandEndYakuLine = {
  readonly yaku: Yaku;
  readonly han: number;
};

export type HandEndSettlement = {
  readonly scoreDeltas: readonly [number, number, number, number];
  readonly payments: readonly HandEndPayment[];
};

export type HandEndWin = {
  readonly han: number;
  readonly fu: number;
  readonly scoreText: string;
  readonly yaku: readonly HandEndYakuLine[];
};

export type HandEndWinWithReveal = HandEndWin & {
  readonly winReveals: readonly HandEndWinReveal[];
};

export type HandEndRonWinner = HandEndWin & {
  readonly winner: OriginalSeat;
  readonly losingSeat: OriginalSeat;
  readonly winningTileId: TileId;
};

export type HandEnd =
  | ({
      readonly kind: HandEndKind.Tsumo;
      readonly winner: OriginalSeat;
      readonly winningTileId: TileId;
    } & HandEndWinWithReveal &
      HandEndSettlement)
  | ({
      readonly kind: HandEndKind.Ron;
      readonly winner: OriginalSeat;
      readonly loser: OriginalSeat;
      readonly winningTileId: TileId;
      /** Additional simultaneous ron winners on the same discard. */
      readonly additionalRonWinners?: readonly HandEndRonWinner[];
    } & HandEndWinWithReveal &
      HandEndSettlement)
  | ({
      readonly kind: HandEndKind.Ryuukyoku;
      readonly tenpaiSeats: readonly OriginalSeat[];
    } & HandEndSettlement);

function parseHandEndSettlement(record: Record<string, unknown>): HandEndSettlement {
  const scoreDeltasRaw = parseNumberArrayOrThrow(
    record['scoreDeltas'],
    'handEnd.scoreDeltas must be an array',
  );
  if (scoreDeltasRaw.length !== 4) {
    throw new Error('handEnd.scoreDeltas must have length 4');
  }
  return {
    scoreDeltas: [scoreDeltasRaw[0]!, scoreDeltasRaw[1]!, scoreDeltasRaw[2]!, scoreDeltasRaw[3]!],
    payments: parseHandEndPayments(record['payments']),
  };
}

type ParseWinningTileId = (
  raw: unknown,
  invalidTileIdErrorMessage: string,
  notInCatalogErrorMessage: (tileId: TileId) => string,
) => TileId;

function parseHandEndCore(
  raw: unknown,
  parseWinningTileId: ParseWinningTileId,
  catalog: TileCatalogMembership | undefined,
): HandEnd {
  const record = parseRecordOrThrow(raw, 'handEnd must be an object');
  const kind = parseStringFromEnumOrThrow(
    record['kind'],
    HandEndKind,
    `handEnd.kind must be one of: ${stringEnumAllowedList(HandEndKind)}`,
  );
  const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
  const tileIdsAllowed = stringEnumAllowedList(TileId);
  const settlement = parseHandEndSettlement(record);

  switch (kind) {
    case HandEndKind.Tsumo:
      return {
        kind,
        winner: parseOriginalSeat(
          record['winner'],
          `handEnd.winner must be one of: ${originalSeatsAllowed}`,
        ),
        winningTileId: parseWinningTileId(
          record['winningTileId'],
          `handEnd.winningTileId must be one of: ${tileIdsAllowed}`,
          (tileId) => `handEnd.winningTileId id "${tileId}" is not in snapshot.tileCatalog`,
        ),
        han: parseNumberOrThrow(record['han'], 'handEnd.han must be a number'),
        fu: parseNumberOrThrow(record['fu'], 'handEnd.fu must be a number'),
        scoreText: parseStringOrThrow(record['scoreText'], 'handEnd.scoreText must be a string'),
        yaku: parseHandEndYaku(record['yaku']),
        winReveals:
          catalog === undefined
            ? []
            : parseHandEndWinRevealsInCatalog(record['winReveals'], catalog),
        ...settlement,
      };
    case HandEndKind.Ron: {
      const primary = parseRonHandEndWin(
        record,
        parseWinningTileId,
        originalSeatsAllowed,
        tileIdsAllowed,
      );
      const extraRaw = record['additionalRonWinners'];
      const additionalRonWinners =
        extraRaw === undefined
          ? undefined
          : parseAdditionalRonWinners(
              extraRaw,
              parseWinningTileId,
              originalSeatsAllowed,
              tileIdsAllowed,
            );
      return {
        kind,
        winner: primary.winner,
        loser: primary.losingSeat,
        winningTileId: primary.winningTileId,
        han: primary.han,
        fu: primary.fu,
        scoreText: primary.scoreText,
        yaku: primary.yaku,
        winReveals:
          catalog === undefined
            ? []
            : parseHandEndWinRevealsInCatalog(record['winReveals'], catalog),
        additionalRonWinners,
        ...settlement,
      };
    }
    case HandEndKind.Ryuukyoku: {
      const tenpaiSeatsRaw = record['tenpaiSeats'];
      if (!Array.isArray(tenpaiSeatsRaw)) {
        throw new Error('handEnd.tenpaiSeats must be an array for ryuukyoku');
      }
      return {
        kind,
        tenpaiSeats: tenpaiSeatsRaw.map((seat, index) =>
          parseOriginalSeat(
            seat,
            `handEnd.tenpaiSeats[${index}] must be one of: ${originalSeatsAllowed}`,
          ),
        ),
        ...settlement,
      };
    }
    default: {
      const _exhaustive: never = kind;
      throw new Error(`handEnd.kind is invalid: ${String(_exhaustive)}`);
    }
  }
}

/** Standalone `handEnd` JSON: global {@link TileId} on winning tiles. */
export function parseHandEnd(raw: unknown): HandEnd {
  return parseHandEndCore(
    raw,
    (tileRaw, invalidTileIdErrorMessage, _notInCatalogErrorMessage) =>
      parseWireTileId(tileRaw, invalidTileIdErrorMessage),
    undefined,
  );
}

/** `handEnd` inside `match_snapshot` kyoku: winning tiles must be in the match catalog. */
export function parseHandEndInCatalog(raw: unknown, catalog: TileCatalogMembership): HandEnd {
  return parseHandEndCore(
    raw,
    (tileRaw, invalidTileIdErrorMessage, notInCatalogErrorMessage) =>
      parseWireTileIdInCatalog(
        tileRaw,
        catalog,
        invalidTileIdErrorMessage,
        notInCatalogErrorMessage,
      ),
    catalog,
  );
}

function parseRonHandEndWin(
  record: Record<string, unknown>,
  parseWinningTileId: ParseWinningTileId,
  originalSeatsAllowed: string,
  tileIdsAllowed: string,
): HandEndRonWinner {
  return {
    winner: parseOriginalSeat(
      record['winner'],
      `handEnd.winner must be one of: ${originalSeatsAllowed}`,
    ),
    losingSeat: parseOriginalSeat(
      record['loser'],
      `handEnd.loser must be one of: ${originalSeatsAllowed}`,
    ),
    winningTileId: parseWinningTileId(
      record['winningTileId'],
      `handEnd.winningTileId must be one of: ${tileIdsAllowed}`,
      (tileId) => `handEnd.winningTileId id "${tileId}" is not in snapshot.tileCatalog`,
    ),
    han: parseNumberOrThrow(record['han'], 'handEnd.han must be a number'),
    fu: parseNumberOrThrow(record['fu'], 'handEnd.fu must be a number'),
    scoreText: parseStringOrThrow(record['scoreText'], 'handEnd.scoreText must be a string'),
    yaku: parseHandEndYaku(record['yaku']),
  };
}

function parseAdditionalRonWinners(
  raw: unknown,
  parseWinningTileId: ParseWinningTileId,
  originalSeatsAllowed: string,
  tileIdsAllowed: string,
): HandEndRonWinner[] {
  if (!Array.isArray(raw)) {
    throw new Error('handEnd.additionalRonWinners must be an array');
  }
  return raw.map((entry, index) => {
    const winnerRecord = parseRecordOrThrow(
      entry,
      `handEnd.additionalRonWinners[${index}] must be an object`,
    );
    const loserField =
      winnerRecord['losingSeat'] ?? winnerRecord['loser'] ?? winnerRecord['loserSeat'];
    return {
      winner: parseOriginalSeat(
        winnerRecord['winner'],
        `handEnd.additionalRonWinners[${index}].winner must be one of: ${originalSeatsAllowed}`,
      ),
      losingSeat: parseOriginalSeat(
        loserField,
        `handEnd.additionalRonWinners[${index}].losingSeat must be one of: ${originalSeatsAllowed}`,
      ),
      winningTileId: parseWinningTileId(
        winnerRecord['winningTileId'],
        `handEnd.additionalRonWinners[${index}].winningTileId must be one of: ${tileIdsAllowed}`,
        (tileId) =>
          `handEnd.additionalRonWinners[${index}].winningTileId id "${tileId}" is not in snapshot.tileCatalog`,
      ),
      han: parseNumberOrThrow(
        winnerRecord['han'],
        `handEnd.additionalRonWinners[${index}].han must be a number`,
      ),
      fu: parseNumberOrThrow(
        winnerRecord['fu'],
        `handEnd.additionalRonWinners[${index}].fu must be a number`,
      ),
      scoreText: parseStringOrThrow(
        winnerRecord['scoreText'],
        `handEnd.additionalRonWinners[${index}].scoreText must be a string`,
      ),
      yaku: parseHandEndYaku(winnerRecord['yaku']),
    };
  });
}

function parseHandEndYaku(raw: unknown): HandEndYakuLine[] {
  if (!Array.isArray(raw)) {
    throw new Error('handEnd.yaku must be an array');
  }
  return raw.map((line, lineIndex) => {
    const yakuLine = parseRecordOrThrow(line, `handEnd.yaku[${lineIndex}] must be an object`);
    return {
      yaku: parseStringFromEnumOrThrow(
        yakuLine['yaku'],
        Yaku,
        `handEnd.yaku[${lineIndex}].yaku must be one of: ${stringEnumAllowedList(Yaku)}`,
      ),
      han: parseNumberOrThrow(yakuLine['han'], `handEnd.yaku[${lineIndex}].han must be a number`),
    };
  });
}
