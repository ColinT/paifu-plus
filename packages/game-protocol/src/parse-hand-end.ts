import { TileId } from '@paifu/tiles';
import { HandEndKind } from './hand-end-kind.js';
import { Yaku } from './yaku.js';
import {
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { parseOriginalSeat } from './parse-original-seat.js';
import { OriginalSeat } from './original-seat.js';
import {
  parseWireTileId,
  parseWireTileIdInCatalog,
  type TileCatalogMembership,
} from './parse-tile-id.js';

export type HandEndYakuLine = {
  readonly yaku: Yaku;
  readonly han: number;
};

export type HandEndWin = {
  readonly han: number;
  readonly fu: number;
  readonly scoreText: string;
  readonly yaku: readonly HandEndYakuLine[];
};

export type HandEndRonWinner = HandEndWin & {
  readonly winner: OriginalSeat;
  readonly losingSeat: OriginalSeat;
  readonly winningTile: TileId;
};

export type HandEnd =
  | ({
      readonly kind: HandEndKind.Tsumo;
      readonly winner: OriginalSeat;
      readonly winningTile: TileId;
    } & HandEndWin)
  | ({
      readonly kind: HandEndKind.Ron;
      readonly winner: OriginalSeat;
      readonly loser: OriginalSeat;
      readonly winningTile: TileId;
      /** Additional simultaneous ron winners on the same discard. */
      readonly additionalRonWinners?: readonly HandEndRonWinner[];
    } & HandEndWin)
  | {
      readonly kind: HandEndKind.Ryuukyoku;
      readonly tenpaiSeats: readonly OriginalSeat[];
    };

type WinningTileParser = {
  parse(
    raw: unknown,
    invalidTileIdErrorMessage: string,
    notInCatalogErrorMessage: (tileId: TileId) => string,
  ): TileId;
};

function globalWinningTileParser(): WinningTileParser {
  return {
    parse(raw, invalidTileIdErrorMessage, _notInCatalogErrorMessage) {
      return parseWireTileId(raw, invalidTileIdErrorMessage);
    },
  };
}

function catalogWinningTileParser(catalog: TileCatalogMembership): WinningTileParser {
  return {
    parse(raw, invalidTileIdErrorMessage, notInCatalogErrorMessage) {
      return parseWireTileIdInCatalog(
        raw,
        catalog,
        invalidTileIdErrorMessage,
        notInCatalogErrorMessage,
      );
    },
  };
}

function parseHandEndCore(raw: unknown, winningTileParser: WinningTileParser): HandEnd {
  const record = parseRecordOrThrow(raw, 'handEnd must be an object');
  const kind = parseStringFromEnumOrThrow(
    record['kind'],
    HandEndKind,
    `handEnd.kind must be one of: ${stringEnumAllowedList(HandEndKind)}`,
  );
  const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
  const tileIdsAllowed = stringEnumAllowedList(TileId);

  switch (kind) {
    case HandEndKind.Tsumo:
      return {
        kind,
        winner: parseOriginalSeat(
          record['winner'],
          `handEnd.winner must be one of: ${originalSeatsAllowed}`,
        ),
        winningTile: winningTileParser.parse(
          record['winningTile'],
          `handEnd.winningTile must be one of: ${tileIdsAllowed}`,
          (tileId) => `handEnd.winningTile id "${tileId}" is not in snapshot.tileCatalog`,
        ),
        han: parseNumberOrThrow(record['han'], 'handEnd.han must be a number'),
        fu: parseNumberOrThrow(record['fu'], 'handEnd.fu must be a number'),
        scoreText: parseStringOrThrow(record['scoreText'], 'handEnd.scoreText must be a string'),
        yaku: parseHandEndYaku(record['yaku']),
      };
    case HandEndKind.Ron: {
      const primary = parseRonHandEndWin(
        record,
        winningTileParser,
        originalSeatsAllowed,
        tileIdsAllowed,
        'handEnd',
      );
      const extraRaw = record['additionalRonWinners'];
      const additionalRonWinners =
        extraRaw === undefined
          ? undefined
          : parseAdditionalRonWinners(
              extraRaw,
              winningTileParser,
              originalSeatsAllowed,
              tileIdsAllowed,
            );
      return {
        kind,
        winner: primary.winner,
        loser: primary.losingSeat,
        winningTile: primary.winningTile,
        han: primary.han,
        fu: primary.fu,
        scoreText: primary.scoreText,
        yaku: primary.yaku,
        additionalRonWinners,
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
  return parseHandEndCore(raw, globalWinningTileParser());
}

/** `handEnd` inside `match_snapshot` kyoku: winning tiles must be in the match catalog. */
export function parseHandEndInCatalog(raw: unknown, catalog: TileCatalogMembership): HandEnd {
  return parseHandEndCore(raw, catalogWinningTileParser(catalog));
}

function parseRonHandEndWin(
  record: Record<string, unknown>,
  winningTileParser: WinningTileParser,
  originalSeatsAllowed: string,
  tileIdsAllowed: string,
  fieldPrefix: string,
): HandEndRonWinner {
  return {
    winner: parseOriginalSeat(
      record['winner'],
      `${fieldPrefix}.winner must be one of: ${originalSeatsAllowed}`,
    ),
    losingSeat: parseOriginalSeat(
      record['loser'],
      `${fieldPrefix}.loser must be one of: ${originalSeatsAllowed}`,
    ),
    winningTile: winningTileParser.parse(
      record['winningTile'],
      `${fieldPrefix}.winningTile must be one of: ${tileIdsAllowed}`,
      (tileId) => `${fieldPrefix}.winningTile id "${tileId}" is not in snapshot.tileCatalog`,
    ),
    han: parseNumberOrThrow(record['han'], `${fieldPrefix}.han must be a number`),
    fu: parseNumberOrThrow(record['fu'], `${fieldPrefix}.fu must be a number`),
    scoreText: parseStringOrThrow(record['scoreText'], `${fieldPrefix}.scoreText must be a string`),
    yaku: parseHandEndYaku(record['yaku']),
  };
}

function parseAdditionalRonWinners(
  raw: unknown,
  winningTileParser: WinningTileParser,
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
    const fieldPrefix = `handEnd.additionalRonWinners[${index}]`;
    const loserField =
      winnerRecord['losingSeat'] ?? winnerRecord['loser'] ?? winnerRecord['loserSeat'];
    return {
      winner: parseOriginalSeat(
        winnerRecord['winner'],
        `${fieldPrefix}.winner must be one of: ${originalSeatsAllowed}`,
      ),
      losingSeat: parseOriginalSeat(
        loserField,
        `${fieldPrefix}.losingSeat must be one of: ${originalSeatsAllowed}`,
      ),
      winningTile: winningTileParser.parse(
        winnerRecord['winningTile'],
        `${fieldPrefix}.winningTile must be one of: ${tileIdsAllowed}`,
        (tileId) => `${fieldPrefix}.winningTile id "${tileId}" is not in snapshot.tileCatalog`,
      ),
      han: parseNumberOrThrow(winnerRecord['han'], `${fieldPrefix}.han must be a number`),
      fu: parseNumberOrThrow(winnerRecord['fu'], `${fieldPrefix}.fu must be a number`),
      scoreText: parseStringOrThrow(
        winnerRecord['scoreText'],
        `${fieldPrefix}.scoreText must be a string`,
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
