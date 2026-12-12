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
  | {
      readonly kind: GameActionKind.Discard;
      readonly tileId: TileId;
      readonly source: DiscardSource;
    }
  | {
      readonly kind: GameActionKind.Riichi;
      readonly tileId: TileId;
      readonly source: DiscardSource;
    }
  | { readonly kind: GameActionKind.Tsumo }
  | { readonly kind: GameActionKind.Ron }
  | { readonly kind: GameActionKind.Pass }
  | { readonly kind: GameActionKind.Pon }
  | { readonly kind: GameActionKind.Chi; readonly tiles: readonly [TileId, TileId] }
  | { readonly kind: GameActionKind.Ankan; readonly tileId: TileId }
  | { readonly kind: GameActionKind.Daiminkan }
  | { readonly kind: GameActionKind.Kakan; readonly tileId: TileId }
  | { readonly kind: GameActionKind.DeclareTenpai }
  | { readonly kind: GameActionKind.DeclareNoten }
  | { readonly kind: GameActionKind.Kyuushu };

function parseDiscardSource(raw: unknown, errorMessage: string): DiscardSource {
  return parseStringFromEnumOrThrow(raw, DiscardSource, errorMessage);
}

/** Client-submitted actions: global {@link TileId} only (catalog checked on the server when applying). */
export function parseGameAction(raw: unknown): GameAction {
  const record = parseRecordOrThrow(raw, 'Game action must be an object');
  const kind = parseStringFromEnumOrThrow(
    record['kind'],
    GameActionKind,
    `Game action field "kind" must be one of: ${stringEnumAllowedList(GameActionKind)}`,
  );
  const tileIdsAllowed = stringEnumAllowedList(TileId);

  switch (kind) {
    case GameActionKind.Discard:
    case GameActionKind.Riichi:
      return {
        kind,
        tileId: parseWireTileId(
          record['tileId'],
          `Game action "${kind}" field "tileId" must be one of: ${tileIdsAllowed}`,
        ),
        source: parseDiscardSource(
          record['source'],
          `Game action "${kind}" field "source" must be one of: ${stringEnumAllowedList(DiscardSource)}`,
        ),
      };
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return {
        kind,
        tileId: parseWireTileId(
          record['tileId'],
          `Game action "${kind}" field "tileId" must be one of: ${tileIdsAllowed}`,
        ),
      };
    case GameActionKind.Chi: {
      const tilesRaw = record['tiles'];
      if (!Array.isArray(tilesRaw) || tilesRaw.length !== 2) {
        throw new Error('Action "chi" requires "tiles" array of length 2');
      }
      return {
        kind: GameActionKind.Chi,
        tiles: [
          parseWireTileId(
            tilesRaw[0],
            `Game action "chi" field "tiles[0]" must be one of: ${tileIdsAllowed}`,
          ),
          parseWireTileId(
            tilesRaw[1],
            `Game action "chi" field "tiles[1]" must be one of: ${tileIdsAllowed}`,
          ),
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

/** Snapshot `legalActions`: tiles must be in the match {@link TileCatalogMembership}. */
export function parseGameActionInCatalog(raw: unknown, catalog: TileCatalogMembership): GameAction {
  const record = parseRecordOrThrow(raw, 'Game action must be an object');
  const kind = parseStringFromEnumOrThrow(
    record['kind'],
    GameActionKind,
    `Game action field "kind" must be one of: ${stringEnumAllowedList(GameActionKind)}`,
  );
  const tileIdsAllowed = stringEnumAllowedList(TileId);

  switch (kind) {
    case GameActionKind.Discard:
    case GameActionKind.Riichi:
      return {
        kind,
        tileId: parseWireTileIdInCatalog(
          record['tileId'],
          catalog,
          `Game action "${kind}" field "tileId" must be one of: ${tileIdsAllowed}`,
          (tileId) =>
            `Game action "${kind}" field "tileId" "${tileId}" is not in snapshot.tileCatalog`,
        ),
        source: parseDiscardSource(
          record['source'],
          `Game action "${kind}" field "source" must be one of: ${stringEnumAllowedList(DiscardSource)}`,
        ),
      };
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return {
        kind,
        tileId: parseWireTileIdInCatalog(
          record['tileId'],
          catalog,
          `Game action "${kind}" field "tileId" must be one of: ${tileIdsAllowed}`,
          (tileId) =>
            `Game action "${kind}" field "tileId" "${tileId}" is not in snapshot.tileCatalog`,
        ),
      };
    case GameActionKind.Chi: {
      const tilesRaw = record['tiles'];
      if (!Array.isArray(tilesRaw) || tilesRaw.length !== 2) {
        throw new Error('Action "chi" requires "tiles" array of length 2');
      }
      return {
        kind: GameActionKind.Chi,
        tiles: [
          parseWireTileIdInCatalog(
            tilesRaw[0],
            catalog,
            `Game action "chi" field "tiles[0]" must be one of: ${tileIdsAllowed}`,
            (tileId) =>
              `Game action "chi" field "tiles[0]" id "${tileId}" is not in snapshot.tileCatalog`,
          ),
          parseWireTileIdInCatalog(
            tilesRaw[1],
            catalog,
            `Game action "chi" field "tiles[1]" must be one of: ${tileIdsAllowed}`,
            (tileId) =>
              `Game action "chi" field "tiles[1]" id "${tileId}" is not in snapshot.tileCatalog`,
          ),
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
