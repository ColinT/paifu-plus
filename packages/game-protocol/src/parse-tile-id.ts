import { TileId } from '@paifu/tiles';
import { parseStringFromEnumOrThrow, stringEnumAllowedList } from '@paifu/parse';

/** @deprecated Use {@link TileId} — wire tile ids are global enum members. */
export type WireTileId = TileId;

const globalTileIdMessage = `must be one of: ${stringEnumAllowedList(TileId)}`;

export type TileCatalogMembership = ReadonlySet<TileId>;

export function parseWireTileId(raw: unknown, path: string): TileId {
  return parseStringFromEnumOrThrow(raw, TileId, `${path} ${globalTileIdMessage}`);
}

export function parseWireTileCatalog(raw: unknown): readonly TileId[] {
  if (!Array.isArray(raw)) {
    throw new Error('snapshot.tileCatalog must be an array');
  }
  const seen = new Set<TileId>();
  const catalog: TileId[] = [];
  for (let index = 0; index < raw.length; index += 1) {
    const tileId = parseWireTileId(raw[index], `snapshot.tileCatalog[${index}]`);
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

export function assertWireTileIdInCatalog(
  tileId: TileId,
  catalog: TileCatalogMembership,
  path: string,
): TileId {
  if (!catalog.has(tileId)) {
    throw new Error(`${path} tile id "${tileId}" is not in snapshot.tileCatalog`);
  }
  return tileId;
}

export function parseWireTileIdInCatalog(
  raw: unknown,
  path: string,
  catalog: TileCatalogMembership,
): TileId {
  return assertWireTileIdInCatalog(parseWireTileId(raw, path), catalog, path);
}

export function parseWireTileIdArray(raw: unknown, path: string): readonly TileId[] {
  if (!Array.isArray(raw)) {
    throw new Error(`${path} must be an array`);
  }
  return raw.map((entry, index) => parseWireTileId(entry, `${path}[${index}]`));
}

export function parseWireTileIdArrayInCatalog(
  raw: unknown,
  path: string,
  catalog: TileCatalogMembership,
): readonly TileId[] {
  if (!Array.isArray(raw)) {
    throw new Error(`${path} must be an array`);
  }
  return raw.map((entry, index) => parseWireTileIdInCatalog(entry, `${path}[${index}]`, catalog));
}
