import { HAND_END_KIND_VALUES, HandEndKind } from './hand-end-kind.js';
import type { HandEndPublicWire, HandEndYakuLineWire } from './hand-end-public-wire.js';
import {
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
} from '@paifu/parse';

export function parseHandEndPublicWire(raw: unknown): HandEndPublicWire {
  const record = parseRecordOrThrow(raw, 'handEnd must be an object');
  const kind = parseStringFromSetOrThrow(
    record['kind'],
    HAND_END_KIND_VALUES,
    `handEnd.kind must be one of: ${[...HAND_END_KIND_VALUES].join(', ')}`,
  ) as HandEndKind;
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
    case HandEndKind.Ryuukyoku:
      return { kind };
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
