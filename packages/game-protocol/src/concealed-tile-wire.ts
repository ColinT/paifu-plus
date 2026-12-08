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
    tile: parseWireTileIdInCatalog(
      record['tile'],
      catalog,
      invalidTileIdErrorMessage,
      notInCatalogErrorMessage,
    ),
  };
}

export function parseConcealedTileWireArray(
  raw: unknown,
  catalog: TileCatalogMembership,
  notArrayErrorMessage: string,
  slotErrorMessages: (index: number) => {
    readonly notObject: string;
    readonly kindInvalid: string;
    readonly invalidTileId: string;
    readonly notInCatalog: (tileId: TileId) => string;
  },
): ConcealedTileWire[] {
  if (!Array.isArray(raw)) {
    throw new Error(notArrayErrorMessage);
  }
  return raw.map((entry, index) => {
    const messages = slotErrorMessages(index);
    return parseConcealedTileWire(
      entry,
      catalog,
      messages.notObject,
      messages.kindInvalid,
      messages.invalidTileId,
      messages.notInCatalog,
    );
  });
}
