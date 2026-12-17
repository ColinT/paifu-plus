import { TileId } from '@paifu/tiles';
import {
  parseBooleanOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
} from '@paifu/parse';
import type { ConcealedTileWire } from './concealed-tile-wire.js';
import { parseConcealedTileWire } from './concealed-tile-wire.js';
import { parseWireTileIdInCatalog, type TileCatalogMembership } from './parse-tile-id.js';

/** Where one tile in a {@link Meld} came from. */
export enum MeldedTileOrigin {
  /** Taken from the melding player's own concealed hand. */
  FromHand = 'from_hand',
  /** The discard this meld was called on. */
  FromDiscard = 'from_discard',
  /** Kakan only: added later from the player's own hand, after the pon was already open. */
  Added = 'added',
}

/**
 * One tile within a {@link Meld}, tagged with its provenance. A discarded tile was already shown
 * face-up to the table, and a kakan's added tile is laid face-up too, so both are plain {@link TileId}; a hand-origin tile reuses
 * {@link ConcealedTileWire} so it can be hidden per-viewer (e.g. an ankan kept concealed until the
 * hand wins) or shown, independently of every other tile in the meld.
 */
export type MeldedTile =
  | { readonly origin: MeldedTileOrigin.FromHand; readonly concealedTile: ConcealedTileWire }
  | {
      readonly origin: MeldedTileOrigin.FromDiscard;
      readonly tileId: TileId;
      readonly isTsumogiri: boolean;
      readonly fromSeat: number;
    }
  | { readonly origin: MeldedTileOrigin.Added; readonly tileId: TileId };

export function parseMeldedTile(
  raw: unknown,
  catalog: TileCatalogMembership,
  notObjectErrorMessage: string,
  originInvalidErrorMessage: string,
  concealedTileNotObjectErrorMessage: string,
  concealedTileKindInvalidErrorMessage: string,
  invalidTileIdErrorMessage: string,
  notInCatalogErrorMessage: (tileId: TileId) => string,
  isTsumogiriErrorMessage: string,
  fromSeatErrorMessage: string,
): MeldedTile {
  const record = parseRecordOrThrow(raw, notObjectErrorMessage);
  const origin = parseStringFromEnumOrThrow(
    record['origin'],
    MeldedTileOrigin,
    originInvalidErrorMessage,
  );
  if (origin === MeldedTileOrigin.Added) {
    return {
      origin,
      tileId: parseWireTileIdInCatalog(
        record['tileId'],
        catalog,
        invalidTileIdErrorMessage,
        notInCatalogErrorMessage,
      ),
    };
  }
  if (origin === MeldedTileOrigin.FromDiscard) {
    return {
      origin,
      tileId: parseWireTileIdInCatalog(
        record['tileId'],
        catalog,
        invalidTileIdErrorMessage,
        notInCatalogErrorMessage,
      ),
      isTsumogiri: parseBooleanOrThrow(record['isTsumogiri'], isTsumogiriErrorMessage),
      fromSeat: parseNumberOrThrow(record['fromSeat'], fromSeatErrorMessage),
    };
  }
  return {
    origin,
    concealedTile: parseConcealedTileWire(
      record['concealedTile'],
      catalog,
      concealedTileNotObjectErrorMessage,
      concealedTileKindInvalidErrorMessage,
      invalidTileIdErrorMessage,
      notInCatalogErrorMessage,
    ),
  };
}
