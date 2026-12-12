import { TileId } from '@paifu/tiles';
import { parseRecordOrThrow, parseStringFromEnumOrThrow } from '@paifu/parse';
import { ConcealedTileVisibility } from './concealed-tile-visibility.js';
import { parseWireTileIdInCatalog, type TileCatalogMembership } from './parse-tile-id.js';

export type ConcealedTileWire =
  | { readonly kind: ConcealedTileVisibility.Hidden }
  | { readonly kind: ConcealedTileVisibility.Shown; readonly tileId: TileId };

export function concealedTilesAllShown(tiles: readonly TileId[]): ConcealedTileWire[] {
  return tiles.map((tileId) => ({ kind: ConcealedTileVisibility.Shown, tileId }));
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
  catalog: TileCatalogMembership,
  notObjectErrorMessage: string,
  kindInvalidErrorMessage: string,
  invalidTileIdErrorMessage: string,
  notInCatalogErrorMessage: (tileId: TileId) => string,
): ConcealedTileWire {
  const record = parseRecordOrThrow(raw, notObjectErrorMessage);
  const kind = parseStringFromEnumOrThrow(
    record['kind'],
    ConcealedTileVisibility,
    kindInvalidErrorMessage,
  );
  if (kind === ConcealedTileVisibility.Hidden) {
    return { kind };
  }
  return {
    kind: ConcealedTileVisibility.Shown,
    tileId: parseWireTileIdInCatalog(
      record['tileId'],
      catalog,
      invalidTileIdErrorMessage,
      notInCatalogErrorMessage,
    ),
  };
}
