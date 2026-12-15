import {
  parseBooleanOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { TileId } from '@paifu/tiles';
import { DiscardSource } from './discard-source.js';
import { GameActionKind } from './game-action-kind.js';
import type { GameActionMeldTile } from './game-action-meld-tile.js';
import {
  parseWireTileId,
  parseWireTileIdInCatalog,
  type TileCatalogMembership,
} from './parse-tile-id.js';

/** Meld-forming kinds and the fixed length of their wire `tiles` array (see table in the type). */
const MELD_TILE_COUNT_BY_KIND: Readonly<
  Record<
    | GameActionKind.Pon
    | GameActionKind.Chi
    | GameActionKind.Ankan
    | GameActionKind.Daiminkan
    | GameActionKind.Kakan,
    number
  >
> = {
  [GameActionKind.Pon]: 3,
  [GameActionKind.Chi]: 3,
  [GameActionKind.Daiminkan]: 4,
  [GameActionKind.Ankan]: 4,
  // The full resulting meld (the embedded pon's 3 tiles plus the newly-added tile), same as
  // every other meld-forming kind — see `GameActionMeldTile.isAddedTile`.
  [GameActionKind.Kakan]: 4,
};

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
  | { readonly kind: GameActionKind.Pon; readonly tiles: readonly GameActionMeldTile[] }
  | { readonly kind: GameActionKind.Chi; readonly tiles: readonly GameActionMeldTile[] }
  | { readonly kind: GameActionKind.Ankan; readonly tiles: readonly GameActionMeldTile[] }
  | { readonly kind: GameActionKind.Daiminkan; readonly tiles: readonly GameActionMeldTile[] }
  | { readonly kind: GameActionKind.Kakan; readonly tiles: readonly GameActionMeldTile[] }
  | { readonly kind: GameActionKind.DeclareTenpai }
  | { readonly kind: GameActionKind.DeclareNoten }
  | { readonly kind: GameActionKind.Kyuushu };

function parseDiscardSource(raw: unknown, errorMessage: string): DiscardSource {
  return parseStringFromEnumOrThrow(raw, DiscardSource, errorMessage);
}

function parseGameActionMeldTileEntry(
  raw: unknown,
  kind: GameActionKind,
  index: number,
): GameActionMeldTile {
  const record = parseRecordOrThrow(
    raw,
    `Game action "${kind}" field "tiles[${index}]" must be an object`,
  );
  return {
    tileId: parseWireTileId(
      record['tileId'],
      `Game action "${kind}" field "tiles[${index}].tileId" must be one of: ${stringEnumAllowedList(TileId)}`,
    ),
    isCalledTile: parseBooleanOrThrow(
      record['isCalledTile'],
      `Game action "${kind}" field "tiles[${index}].isCalledTile" must be a boolean`,
    ),
    isAddedTile: parseBooleanOrThrow(
      record['isAddedTile'],
      `Game action "${kind}" field "tiles[${index}].isAddedTile" must be a boolean`,
    ),
    isConcealedFromOtherPlayers: parseBooleanOrThrow(
      record['isConcealedFromOtherPlayers'],
      `Game action "${kind}" field "tiles[${index}].isConcealedFromOtherPlayers" must be a boolean`,
    ),
  };
}

function parseGameActionMeldTileEntryInCatalog(
  raw: unknown,
  kind: GameActionKind,
  index: number,
  catalog: TileCatalogMembership,
): GameActionMeldTile {
  const record = parseRecordOrThrow(
    raw,
    `Game action "${kind}" field "tiles[${index}]" must be an object`,
  );
  return {
    tileId: parseWireTileIdInCatalog(
      record['tileId'],
      catalog,
      `Game action "${kind}" field "tiles[${index}].tileId" must be one of: ${stringEnumAllowedList(TileId)}`,
      (tileId) =>
        `Game action "${kind}" field "tiles[${index}].tileId" "${tileId}" is not in snapshot.tileCatalog`,
    ),
    isCalledTile: parseBooleanOrThrow(
      record['isCalledTile'],
      `Game action "${kind}" field "tiles[${index}].isCalledTile" must be a boolean`,
    ),
    isAddedTile: parseBooleanOrThrow(
      record['isAddedTile'],
      `Game action "${kind}" field "tiles[${index}].isAddedTile" must be a boolean`,
    ),
    isConcealedFromOtherPlayers: parseBooleanOrThrow(
      record['isConcealedFromOtherPlayers'],
      `Game action "${kind}" field "tiles[${index}].isConcealedFromOtherPlayers" must be a boolean`,
    ),
  };
}

function parseGameActionMeldTiles(
  raw: unknown,
  kind: keyof typeof MELD_TILE_COUNT_BY_KIND,
): readonly GameActionMeldTile[] {
  const expectedLength = MELD_TILE_COUNT_BY_KIND[kind];
  if (!Array.isArray(raw) || raw.length !== expectedLength) {
    throw new Error(`Action "${kind}" requires "tiles" array of length ${expectedLength}`);
  }
  return raw.map((entry, index) => parseGameActionMeldTileEntry(entry, kind, index));
}

function parseGameActionMeldTilesInCatalog(
  raw: unknown,
  kind: keyof typeof MELD_TILE_COUNT_BY_KIND,
  catalog: TileCatalogMembership,
): readonly GameActionMeldTile[] {
  const expectedLength = MELD_TILE_COUNT_BY_KIND[kind];
  if (!Array.isArray(raw) || raw.length !== expectedLength) {
    throw new Error(`Action "${kind}" requires "tiles" array of length ${expectedLength}`);
  }
  return raw.map((entry, index) =>
    parseGameActionMeldTileEntryInCatalog(entry, kind, index, catalog),
  );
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
    case GameActionKind.Pon:
    case GameActionKind.Chi:
    case GameActionKind.Ankan:
    case GameActionKind.Daiminkan:
    case GameActionKind.Kakan:
      return { kind, tiles: parseGameActionMeldTiles(record['tiles'], kind) };
    case GameActionKind.Tsumo:
    case GameActionKind.Ron:
    case GameActionKind.Pass:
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
    case GameActionKind.Pon:
    case GameActionKind.Chi:
    case GameActionKind.Ankan:
    case GameActionKind.Daiminkan:
    case GameActionKind.Kakan:
      return { kind, tiles: parseGameActionMeldTilesInCatalog(record['tiles'], kind, catalog) };
    case GameActionKind.Tsumo:
    case GameActionKind.Ron:
    case GameActionKind.Pass:
    case GameActionKind.DeclareTenpai:
    case GameActionKind.DeclareNoten:
    case GameActionKind.Kyuushu:
      return { kind };
    default:
      throw new Error(`Unhandled game action kind: ${kind}`);
  }
}
