import { TileId } from '@paifu/tiles';
import {
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { ConcealedTileVisibility } from './concealed-tile-visibility.js';
import { parseWireTileIdInCatalog, type TileCatalogMembership } from './parse-tile-id.js';

export type ConcealedTileWire =
  | { readonly kind: ConcealedTileVisibility.Hidden }
  | { readonly kind: ConcealedTileVisibility.Shown; readonly tile: TileId };

export function concealedTilesAllShown(tiles: readonly TileId[]): ConcealedTileWire[] {
  return tiles.map((tile) => ({ kind: ConcealedTileVisibility.Shown, tile }));
}

export function concealedTilesAllHidden(length: number): ConcealedTileWire[] {
  const slots: ConcealedTileWire[] = [];
  for (let index = 0; index < length; index += 1) {
    slots.push({ kind: ConcealedTileVisibility.Hidden });
  }
  return slots;
}

export function parseConcealedTileWire(
  raw: unknown,
  path: string,
  catalog: TileCatalogMembership,
): ConcealedTileWire {
  const record = parseRecordOrThrow(raw, `${path} must be an object`);
  const kind = parseStringFromEnumOrThrow(
    record['kind'],
    ConcealedTileVisibility,
    `${path}.kind must be one of: ${stringEnumAllowedList(ConcealedTileVisibility)}`,
  );
  if (kind === ConcealedTileVisibility.Hidden) {
    return { kind };
  }
  return {
    kind: ConcealedTileVisibility.Shown,
    tile: parseWireTileIdInCatalog(record['tile'], `${path}.tile`, catalog),
  };
}

export function parseConcealedTileWireArray(
  raw: unknown,
  path: string,
  catalog: TileCatalogMembership,
): ConcealedTileWire[] {
  if (!Array.isArray(raw)) {
    throw new Error(`${path} must be an array`);
  }
  return raw.map((entry, index) => parseConcealedTileWire(entry, `${path}[${index}]`, catalog));
}
