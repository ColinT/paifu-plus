import { type Meld, type ParseMeldErrorMessages, parseMelds } from './meld.js';
import { MeldKind } from './meld-kind.js';
import {
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { TileId } from '@paifu/tiles';
import { ConcealedTileVisibility } from './concealed-tile-visibility.js';
import { parseOriginalSeat } from './parse-original-seat.js';
import { OriginalSeat } from './original-seat.js';
import type { ConcealedTileWire } from './concealed-tile-wire.js';
import { parseConcealedTileWireArray } from './concealed-tile-wire.js';
import { parseWireTileIdInCatalog, type TileCatalogMembership } from './parse-tile-id.js';

/** One seated player on `match_snapshot`. */
export type Player = {
  readonly originalSeat: OriginalSeat;
  readonly playerId: string;
  readonly displayName: string;
  readonly score: number;
  readonly riichi: boolean;
  readonly melds: readonly Meld[];
  readonly discards: readonly { readonly tile: TileId; readonly tsumogiri: boolean }[];
  readonly concealedCount: number;
  /** Per-slot visibility for this viewer; length must equal `concealedCount` when set. */
  readonly concealedTiles?: readonly ConcealedTileWire[];
};

export function parsePlayer(raw: unknown, catalog: TileCatalogMembership): Player {
  const record = parseRecordOrThrow(raw, 'player seat must be an object');
  const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
  const tileIdsAllowed = stringEnumAllowedList(TileId);
  const meldKindsAllowed = stringEnumAllowedList(MeldKind);
  return {
    originalSeat: parseOriginalSeat(
      record['originalSeat'],
      `player.originalSeat must be one of: ${originalSeatsAllowed}`,
    ),
    playerId: parseStringOrThrow(record['playerId'], 'player.playerId must be a string'),
    displayName: parseStringOrThrow(record['displayName'], 'player.displayName must be a string'),
    score: parseNumberOrThrow(record['score'], 'player.score must be a number'),
    riichi: record['riichi'] === true,
    melds: parseMelds(
      record['melds'],
      'player.melds must be an array',
      playerMeldErrorMessages(meldKindsAllowed),
    ),
    discards: parseDiscardPond(record['discards'], catalog, tileIdsAllowed),
    concealedCount: parseNumberOrThrow(
      record['concealedCount'],
      'player.concealedCount must be a number',
    ),
    ...parseOptionalConcealedTiles(record, catalog, tileIdsAllowed),
  };
}

function playerMeldErrorMessages(
  meldKindsAllowed: string,
): (meldIndex: number) => ParseMeldErrorMessages {
  return (meldIndex) => {
    const prefix = `player.melds[${meldIndex}]`;
    return {
      notObject: `${prefix} must be an object`,
      tilesNotArray: `${prefix}.tiles must be an array`,
      tileElementNotNumber: (tileIndex) => `${prefix}.tiles[${tileIndex}] must be a number`,
      kindInvalid: `${prefix}.kind must be one of: ${meldKindsAllowed}`,
      fromSeatRequired: `${prefix}.fromSeat is required for open melds`,
      fromSeatNotNumber: `${prefix}.fromSeat must be a number`,
      fromSeatMustNotBeSet: `${prefix}.fromSeat must not be set for ankan`,
    };
  };
}

function concealedSlotErrorMessages(
  fieldPrefix: string,
  index: number,
  tileIdsAllowed: string,
): {
  readonly notObject: string;
  readonly kindInvalid: string;
  readonly invalidTileId: string;
  readonly notInCatalog: (tileId: TileId) => string;
} {
  const prefix = `${fieldPrefix}[${index}]`;
  const kindAllowed = stringEnumAllowedList(ConcealedTileVisibility);
  return {
    notObject: `${prefix} must be an object`,
    kindInvalid: `${prefix}.kind must be one of: ${kindAllowed}`,
    invalidTileId: `${prefix}.tile must be one of: ${tileIdsAllowed}`,
    notInCatalog: (tileId) => `${prefix}.tile id "${tileId}" is not in snapshot.tileCatalog`,
  };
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
  const concealedTiles = parseConcealedTileWireArray(
    concealedTilesRaw,
    catalog,
    'player.concealedTiles must be an array',
    (index) => concealedSlotErrorMessages('player.concealedTiles', index, tileIdsAllowed),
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
      tsumogiri: discardRecord['tsumogiri'] === true,
    };
  });
}
