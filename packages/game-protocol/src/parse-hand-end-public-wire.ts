import { HandEndKind } from './hand-end-kind.js';
import {
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';

export type HandEndYakuLineWire = {
  readonly name: string;
  readonly han: number;
};

export type HandEndWinPublicWire = {
  readonly han: number;
  readonly fu: number;
  readonly scoreText: string;
  readonly yaku: readonly HandEndYakuLineWire[];
};

export type HandEndPublicWire =
  | ({
      readonly kind: HandEndKind.Tsumo;
      readonly winner: number;
      readonly winningTile: number;
    } & HandEndWinPublicWire)
  | ({
      readonly kind: HandEndKind.Ron;
      readonly winner: number;
      readonly loser: number;
      readonly winningTile: number;
    } & HandEndWinPublicWire)
  | {
      readonly kind: HandEndKind.Ryuukyoku;
      readonly tenpaiSeats: readonly number[];
    };

export function parseHandEndPublicWire(raw: unknown): HandEndPublicWire {
  const record = parseRecordOrThrow(raw, 'handEnd must be an object');
  const kind = parseStringFromEnumOrThrow(
    record['kind'],
    HandEndKind,
    `handEnd.kind must be one of: ${stringEnumAllowedList(HandEndKind)}`,
  );
  switch (kind) {
    case HandEndKind.Tsumo:
      return {
        kind,
        winner: parseNumberOrThrow(record['winner'], 'handEnd.winner must be a number'),
        winningTile: parseNumberOrThrow(
          record['winningTile'],
          'handEnd.winningTile must be a number',
        ),
        han: parseNumberOrThrow(record['han'], 'handEnd.han must be a number'),
        fu: parseNumberOrThrow(record['fu'], 'handEnd.fu must be a number'),
        scoreText: parseStringOrThrow(record['scoreText'], 'handEnd.scoreText must be a string'),
        yaku: parseHandEndYakuWire(record['yaku']),
      };
    case HandEndKind.Ron:
      return {
        kind,
        winner: parseNumberOrThrow(record['winner'], 'handEnd.winner must be a number'),
        loser: parseNumberOrThrow(record['loser'], 'handEnd.loser must be a number'),
        winningTile: parseNumberOrThrow(
          record['winningTile'],
          'handEnd.winningTile must be a number',
        ),
        han: parseNumberOrThrow(record['han'], 'handEnd.han must be a number'),
        fu: parseNumberOrThrow(record['fu'], 'handEnd.fu must be a number'),
        scoreText: parseStringOrThrow(record['scoreText'], 'handEnd.scoreText must be a string'),
        yaku: parseHandEndYakuWire(record['yaku']),
      };
    case HandEndKind.Ryuukyoku: {
      const tenpaiSeatsRaw = record['tenpaiSeats'];
      if (!Array.isArray(tenpaiSeatsRaw)) {
        throw new Error('handEnd.tenpaiSeats must be an array for ryuukyoku');
      }
      return {
        kind,
        tenpaiSeats: tenpaiSeatsRaw.map((seat, index) =>
          parseNumberOrThrow(seat, `handEnd.tenpaiSeats[${index}] must be a number`),
        ),
      };
    }
    default: {
      const _exhaustive: never = kind;
      throw new Error(`handEnd.kind is invalid: ${String(_exhaustive)}`);
    }
  }
}

function parseHandEndYakuWire(raw: unknown): HandEndYakuLineWire[] {
  if (!Array.isArray(raw)) {
    throw new Error('handEnd.yaku must be an array');
  }
  return raw.map((line, lineIndex) => {
    const yakuLine = parseRecordOrThrow(line, `handEnd.yaku[${lineIndex}] must be an object`);
    return {
      name: parseStringOrThrow(yakuLine['name'], `yaku[${lineIndex}].name must be a string`),
      han: parseNumberOrThrow(yakuLine['han'], `yaku[${lineIndex}].han must be a number`),
    };
  });
}
