import { parseNumberOrThrow, parseRecordOrThrow, parseStringOrThrow } from '@paifu/parse';
import type { GameActionWire } from './message-types.js';

const ACTION_KINDS = new Set([
  'discard',
  'riichi',
  'tsumo',
  'ron',
  'pass',
  'pon',
  'chi',
  'ankan',
  'daiminkan',
  'kakan',
]);

export function parseGameActionWire(raw: unknown): GameActionWire {
  const record = parseRecordOrThrow(raw, 'Game action must be an object');
  const kind = parseStringOrThrow(record['kind'], 'Game action field "kind" must be a string');
  if (!ACTION_KINDS.has(kind)) {
    throw new Error(`Unknown game action kind: ${kind}`);
  }
  switch (kind) {
    case 'discard':
    case 'riichi':
    case 'ankan':
    case 'kakan':
      return {
        kind,
        tile: parseNumberOrThrow(record['tile'], `Action "${kind}" requires numeric "tile"`),
      };
    case 'chi': {
      const tilesRaw = record['tiles'];
      if (!Array.isArray(tilesRaw) || tilesRaw.length !== 2) {
        throw new Error('Action "chi" requires "tiles" array of length 2');
      }
      return {
        kind: 'chi',
        tiles: [
          parseNumberOrThrow(tilesRaw[0], 'chi tiles[0] must be a number'),
          parseNumberOrThrow(tilesRaw[1], 'chi tiles[1] must be a number'),
        ],
      };
    }
    case 'tsumo':
    case 'ron':
    case 'pass':
    case 'pon':
    case 'daiminkan':
      return { kind };
    default:
      throw new Error(`Unhandled game action kind: ${kind}`);
  }
}
