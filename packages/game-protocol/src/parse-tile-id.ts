import { parseStringFromEnumOrThrow, stringEnumAllowedList } from '@paifu/parse';
import { TileId } from '@paifu/tiles';

/** @deprecated Use {@link TileId} — wire tile ids are global enum members. */
export type WireTileId = TileId;

export type TileCatalogMembership = ReadonlySet<TileId>;

/** Validates a global {@link TileId}; `errorMessage` is shown verbatim on failure. */
export function parseWireTileId(raw: unknown, errorMessage: string): TileId {
  return parseStringFromEnumOrThrow(raw, TileId, errorMessage);
}

/** Validates enum + catalog membership; caller supplies full messages (catalog message may use parsed id). */
export function parseWireTileIdInCatalog(
  raw: unknown,
  catalog: TileCatalogMembership,
  invalidTileIdErrorMessage: string,
  notInCatalogErrorMessage: (tileId: TileId) => string,
): TileId {
  const tileId = parseWireTileId(raw, invalidTileIdErrorMessage);
  if (!catalog.has(tileId)) {
    throw new Error(notInCatalogErrorMessage(tileId));
  }
  return tileId;
}

export function parseWireTileCatalog(raw: unknown): readonly TileId[] {
  if (!Array.isArray(raw)) {
    throw new Error('snapshot.tileCatalog must be an array');
  }
  const allowed = stringEnumAllowedList(TileId);
  const seen = new Set<TileId>();
  const catalog: TileId[] = [];
  for (let index = 0; index < raw.length; index += 1) {
    const tileId = parseStringFromEnumOrThrow(
      raw[index],
      TileId,
      `snapshot.tileCatalog[${index}] must be one of: ${allowed}`,
    );
    if (seen.has(tileId)) {
      throw new Error(`snapshot.tileCatalog[${index}] duplicate tile id: ${tileId}`);
    }
    seen.add(tileId);
    catalog.push(tileId);
  }
  return catalog;
}

export function getTileCatalogMembership(catalog: readonly TileId[]): TileCatalogMembership {
  return new Set(catalog);
}

export function parseWireTileIdArray(
  raw: unknown,
  notArrayErrorMessage: string,
  elementErrorMessage: (index: number) => string,
): readonly TileId[] {
  if (!Array.isArray(raw)) {
    throw new Error(notArrayErrorMessage);
  }
  return raw.map((entry, index) => parseWireTileId(entry, elementErrorMessage(index)));
}

export function parseWireTileIdArrayInCatalog(
  raw: unknown,
  catalog: TileCatalogMembership,
  notArrayErrorMessage: string,
  elementInvalidTileIdErrorMessage: (index: number) => string,
  elementNotInCatalogErrorMessage: (index: number, tileId: TileId) => string,
): readonly TileId[] {
  if (!Array.isArray(raw)) {
    throw new Error(notArrayErrorMessage);
  }
  return raw.map((entry, index) =>
    parseWireTileIdInCatalog(entry, catalog, elementInvalidTileIdErrorMessage(index), (tileId) =>
      elementNotInCatalogErrorMessage(index, tileId),
    ),
  );
}
