import { parseNumberOrThrow, parseRecordOrThrow, parseStringFromSetOrThrow } from '@paifu/parse';
import { DISCARD_SOURCE_VALUES, DiscardSource } from './discard-source.js';
import { GAME_ACTION_KIND_VALUES, GameActionKind } from './game-action-kind.js';
import type { GameActionWire } from './message-types.js';

function parseDiscardSource(raw: unknown, label: string): DiscardSource {
  return parseStringFromSetOrThrow(
    raw,
    DISCARD_SOURCE_VALUES,
    `${label} must be one of: ${[...DISCARD_SOURCE_VALUES].join(', ')}`,
  ) as DiscardSource;
}

export function parseGameActionWire(raw: unknown): GameActionWire {
  const record = parseRecordOrThrow(raw, 'Game action must be an object');
  const kind = parseStringFromSetOrThrow(
    record['kind'],
    GAME_ACTION_KIND_VALUES,
    `Game action field "kind" must be one of: ${[...GAME_ACTION_KIND_VALUES].join(', ')}`,
  ) as GameActionKind;

  switch (kind) {
    case GameActionKind.Discard:
    case GameActionKind.Riichi:
      return {
        kind,
        tile: parseNumberOrThrow(record['tile'], `Action "${kind}" requires numeric "tile"`),
        source: parseDiscardSource(record['source'], `Action "${kind}" field "source"`),
      };
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return {
        kind,
        tile: parseNumberOrThrow(record['tile'], `Action "${kind}" requires numeric "tile"`),
      };
    case GameActionKind.Chi: {
      const tilesRaw = record['tiles'];
      if (!Array.isArray(tilesRaw) || tilesRaw.length !== 2) {
        throw new Error('Action "chi" requires "tiles" array of length 2');
      }
      return {
        kind: GameActionKind.Chi,
        tiles: [
          parseNumberOrThrow(tilesRaw[0], 'chi tiles[0] must be a number'),
          parseNumberOrThrow(tilesRaw[1], 'chi tiles[1] must be a number'),
        ],
      };
    }
    case GameActionKind.Tsumo:
    case GameActionKind.Ron:
    case GameActionKind.Pass:
    case GameActionKind.Pon:
    case GameActionKind.Daiminkan:
      return { kind };
    default:
      throw new Error(`Unhandled game action kind: ${kind}`);
  }
}
