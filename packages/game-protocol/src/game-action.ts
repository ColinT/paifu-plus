import {
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { DiscardSource } from './discard-source.js';
import { GameActionKind } from './game-action-kind.js';
import { parseWireTileId } from './parse-tile-id.js';

/** Player intent on the authoritative match (JSON-friendly). */
export type GameAction =
  | { readonly kind: GameActionKind.Discard; readonly tile: string; readonly source: DiscardSource }
  | { readonly kind: GameActionKind.Riichi; readonly tile: string; readonly source: DiscardSource }
  | { readonly kind: GameActionKind.Tsumo }
  | { readonly kind: GameActionKind.Ron }
  | { readonly kind: GameActionKind.Pass }
  | { readonly kind: GameActionKind.Pon }
  | { readonly kind: GameActionKind.Chi; readonly tiles: readonly [string, string] }
  | { readonly kind: GameActionKind.Ankan; readonly tile: string }
  | { readonly kind: GameActionKind.Daiminkan }
  | { readonly kind: GameActionKind.Kakan; readonly tile: string }
  | { readonly kind: GameActionKind.DeclareTenpai }
  | { readonly kind: GameActionKind.DeclareNoten }
  | { readonly kind: GameActionKind.Kyuushu };

function parseDiscardSource(raw: unknown, label: string): DiscardSource {
  return parseStringFromEnumOrThrow(
    raw,
    DiscardSource,
    `${label} must be one of: ${stringEnumAllowedList(DiscardSource)}`,
  );
}

export function parseGameAction(raw: unknown): GameAction {
  const record = parseRecordOrThrow(raw, 'Game action must be an object');
  const kind = parseStringFromEnumOrThrow(
    record['kind'],
    GameActionKind,
    `Game action field "kind" must be one of: ${stringEnumAllowedList(GameActionKind)}`,
  );

  switch (kind) {
    case GameActionKind.Discard:
    case GameActionKind.Riichi:
      return {
        kind,
        tile: parseWireTileId(record['tile'], `Action "${kind}" field "tile"`),
        source: parseDiscardSource(record['source'], `Action "${kind}" field "source"`),
      };
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return {
        kind,
        tile: parseWireTileId(record['tile'], `Action "${kind}" field "tile"`),
      };
    case GameActionKind.Chi: {
      const tilesRaw = record['tiles'];
      if (!Array.isArray(tilesRaw) || tilesRaw.length !== 2) {
        throw new Error('Action "chi" requires "tiles" array of length 2');
      }
      return {
        kind: GameActionKind.Chi,
        tiles: [
          parseWireTileId(tilesRaw[0], 'chi tiles[0]'),
          parseWireTileId(tilesRaw[1], 'chi tiles[1]'),
        ],
      };
    }
    case GameActionKind.Tsumo:
    case GameActionKind.Ron:
    case GameActionKind.Pass:
    case GameActionKind.Pon:
    case GameActionKind.Daiminkan:
    case GameActionKind.DeclareTenpai:
    case GameActionKind.DeclareNoten:
    case GameActionKind.Kyuushu:
      return { kind };
    default:
      throw new Error(`Unhandled game action kind: ${kind}`);
  }
}
