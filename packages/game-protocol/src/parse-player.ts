import { type Meld } from './meld.js';
import { MeldKind } from './meld-kind.js';
import {
  parseBooleanOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { TileId } from '@paifu/tiles';
import { ConcealedTileVisibility } from './concealed-tile-visibility.js';
import { parseOriginalSeat } from './parse-original-seat.js';
import { OriginalSeat } from './original-seat.js';
import type { ConcealedTileWire } from './concealed-tile-wire.js';
import { parseConcealedTileWire } from './concealed-tile-wire.js';
import { parseWireTileIdInCatalog, type TileCatalogMembership } from './parse-tile-id.js';

/** One seated player on `match_snapshot`. */
export type Player = {
  readonly originalSeat: OriginalSeat;
  readonly playerId: string;
  readonly displayName: string;
  readonly score: number;
  readonly isRiichi: boolean;
  readonly melds: readonly Meld[];
  readonly discards: readonly { readonly tile: TileId; readonly isTsumogiri: boolean }[];
  readonly concealedCount: number;
  /** Per-slot visibility for this viewer; length must equal `concealedCount` when set. */
  readonly concealedTiles?: readonly ConcealedTileWire[];
};

export function parsePlayer(raw: unknown, catalog: TileCatalogMembership): Player {
  const record = parseRecordOrThrow(raw, 'player seat must be an object');
  const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
  const tileIdsAllowed = stringEnumAllowedList(TileId);
  return {
    originalSeat: parseOriginalSeat(
      record['originalSeat'],
      `player.originalSeat must be one of: ${originalSeatsAllowed}`,
    ),
    playerId: parseStringOrThrow(record['playerId'], 'player.playerId must be a string'),
    displayName: parseStringOrThrow(record['displayName'], 'player.displayName must be a string'),
    score: parseNumberOrThrow(record['score'], 'player.score must be a number'),
    isRiichi: parseBooleanOrThrow(record['isRiichi'], 'player.isRiichi must be a boolean'),
    melds: parsePlayerMelds(record['melds'], catalog, tileIdsAllowed),
    discards: parseDiscardPond(record['discards'], catalog, tileIdsAllowed),
    concealedCount: parseNumberOrThrow(
      record['concealedCount'],
      'player.concealedCount must be a number',
    ),
    ...parseOptionalConcealedTiles(record, catalog, tileIdsAllowed),
  };
}

function parsePlayerMelds(
  raw: unknown,
  catalog: TileCatalogMembership,
  tileIdsAllowed: string,
): readonly Meld[] {
  if (!Array.isArray(raw)) {
    throw new Error('player.melds must be an array');
  }
  const meldKindsAllowed = stringEnumAllowedList(MeldKind);
  return raw.map((entry, meldIndex) => {
    const meldRecord = parseRecordOrThrow(entry, `player.melds[${meldIndex}] must be an object`);
    const tilesRaw = meldRecord['tiles'];
    if (!Array.isArray(tilesRaw)) {
      throw new Error(`player.melds[${meldIndex}].tiles must be an array`);
    }
    const tiles = tilesRaw.map((tileEntry, tileIndex) =>
      parseWireTileIdInCatalog(
        tileEntry,
        catalog,
        `player.melds[${meldIndex}].tiles[${tileIndex}] must be one of: ${tileIdsAllowed}`,
        (tileId) =>
          `player.melds[${meldIndex}].tiles[${tileIndex}] id "${tileId}" is not in snapshot.tileCatalog`,
      ),
    );
    const kind = parseStringFromEnumOrThrow(
      meldRecord['kind'],
      MeldKind,
      `player.melds[${meldIndex}].kind must be one of: ${meldKindsAllowed}`,
    );
    switch (kind) {
      case MeldKind.Ankan:
        if (meldRecord['fromSeat'] !== undefined && meldRecord['fromSeat'] !== null) {
          throw new Error(`player.melds[${meldIndex}].fromSeat must not be set for ankan`);
        }
        return { kind, tiles };
      case MeldKind.Chi:
      case MeldKind.Pon:
      case MeldKind.Daiminkan:
      case MeldKind.Kakan: {
        const fromSeat = meldRecord['fromSeat'];
        if (fromSeat === undefined || fromSeat === null) {
          throw new Error(`player.melds[${meldIndex}].fromSeat is required for open melds`);
        }
        return {
          kind,
          tiles,
          calledTileIndex: parseNumberOrThrow(
            meldRecord['calledTileIndex'],
            `player.melds[${meldIndex}].calledTileIndex must be a number`,
          ),
          isCalledTileTsumogiri: parseBooleanOrThrow(
            meldRecord['isCalledTileTsumogiri'],
            `player.melds[${meldIndex}].isCalledTileTsumogiri must be a boolean`,
          ),
          fromSeat: parseNumberOrThrow(
            fromSeat,
            `player.melds[${meldIndex}].fromSeat must be a number`,
          ),
        };
      }
    }
  });
}

function parseOptionalConcealedTiles(
  record: Record<string, unknown>,
  catalog: TileCatalogMembership,
  tileIdsAllowed: string,
): { concealedTiles?: ConcealedTileWire[] } {
  const concealedTilesRaw = record['concealedTiles'];
  if (concealedTilesRaw === undefined || concealedTilesRaw === null) {
    return {};
  }
  if (!Array.isArray(concealedTilesRaw)) {
    throw new Error('player.concealedTiles must be an array');
  }
  const kindAllowed = stringEnumAllowedList(ConcealedTileVisibility);
  const concealedTiles = concealedTilesRaw.map((entry, index) =>
    parseConcealedTileWire(
      entry,
      catalog,
      `player.concealedTiles[${index}] must be an object`,
      `player.concealedTiles[${index}].kind must be one of: ${kindAllowed}`,
      `player.concealedTiles[${index}].tile must be one of: ${tileIdsAllowed}`,
      (tileId) =>
        `player.concealedTiles[${index}].tile id "${tileId}" is not in snapshot.tileCatalog`,
    ),
  );
  const concealedCount = parseNumberOrThrow(
    record['concealedCount'],
    'player.concealedCount must be a number',
  );
  if (concealedTiles.length !== concealedCount) {
    throw new Error('player.concealedTiles length must match player.concealedCount');
  }
  return { concealedTiles };
}

function parseDiscardPond(
  raw: unknown,
  catalog: TileCatalogMembership,
  tileIdsAllowed: string,
): Player['discards'] {
  if (!Array.isArray(raw)) {
    throw new Error('player.discards must be an array');
  }
  return raw.map((entry, index) => {
    const discardRecord = parseRecordOrThrow(entry, `player.discards[${index}] must be an object`);
    return {
      tile: parseWireTileIdInCatalog(
        discardRecord['tile'],
        catalog,
        `player.discards[${index}].tile must be one of: ${tileIdsAllowed}`,
        (tileId) => `player.discards[${index}].tile id "${tileId}" is not in snapshot.tileCatalog`,
      ),
      isTsumogiri: parseBooleanOrThrow(
        discardRecord['isTsumogiri'],
        `player.discards[${index}].isTsumogiri must be a boolean`,
      ),
    };
  });
}
