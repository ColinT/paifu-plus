import {
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { TileId } from '@paifu/tiles';
import { DiscardSource } from './discard-source.js';
import { GameActionKind } from './game-action-kind.js';
import {
  parseWireTileId,
  parseWireTileIdInCatalog,
  type TileCatalogMembership,
} from './parse-tile-id.js';

/** Player intent on the authoritative match (JSON-friendly). */
export type GameAction =
  | { readonly kind: GameActionKind.Discard; readonly tile: TileId; readonly source: DiscardSource }
  | { readonly kind: GameActionKind.Riichi; readonly tile: TileId; readonly source: DiscardSource }
  | { readonly kind: GameActionKind.Tsumo }
  | { readonly kind: GameActionKind.Ron }
  | { readonly kind: GameActionKind.Pass }
  | { readonly kind: GameActionKind.Pon }
  | { readonly kind: GameActionKind.Chi; readonly tiles: readonly [TileId, TileId] }
  | { readonly kind: GameActionKind.Ankan; readonly tile: TileId }
  | { readonly kind: GameActionKind.Daiminkan }
  | { readonly kind: GameActionKind.Kakan; readonly tile: TileId }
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

type ParseActionTile = (raw: unknown, path: string) => TileId;

function parseGameActionWithTileParser(raw: unknown, parseTile: ParseActionTile): GameAction {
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
        tile: parseTile(record['tile'], `Action "${kind}" field "tile"`),
        source: parseDiscardSource(record['source'], `Action "${kind}" field "source"`),
      };
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return {
        kind,
        tile: parseTile(record['tile'], `Action "${kind}" field "tile"`),
      };
    case GameActionKind.Chi: {
      const tilesRaw = record['tiles'];
      if (!Array.isArray(tilesRaw) || tilesRaw.length !== 2) {
        throw new Error('Action "chi" requires "tiles" array of length 2');
      }
      return {
        kind: GameActionKind.Chi,
        tiles: [parseTile(tilesRaw[0], 'chi tiles[0]'), parseTile(tilesRaw[1], 'chi tiles[1]')],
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

/** Client-submitted actions: global {@link TileId} only (catalog checked on the server when applying). */
export function parseGameAction(raw: unknown): GameAction {
  return parseGameActionWithTileParser(raw, (tileRaw, path) => parseWireTileId(tileRaw, path));
}

/** Snapshot `legalActions`: tiles must be in the match {@link TileCatalogMembership}. */
export function parseGameActionInCatalog(raw: unknown, catalog: TileCatalogMembership): GameAction {
  return parseGameActionWithTileParser(raw, (tileRaw, path) =>
    parseWireTileIdInCatalog(tileRaw, path, catalog),
  );
}
