import { type Meld, parseMelds } from './meld.js';
import { parseRecordOrThrow, parseStringOrThrow } from '@paifu/parse';
import { TileId } from '@paifu/tiles';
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
  return {
    originalSeat: parseOriginalSeat(record['originalSeat'], 'player.originalSeat'),
    playerId: parseStringOrThrow(record['playerId'], 'player.playerId must be a string'),
    displayName: parseStringOrThrow(record['displayName'], 'player.displayName must be a string'),
    score: parseNumberField(record['score'], 'player.score'),
    riichi: record['riichi'] === true,
    melds: parseMelds(record['melds'], 'player.melds'),
    discards: parseDiscardPond(record['discards'], catalog),
    concealedCount: parseNumberField(record['concealedCount'], 'player.concealedCount'),
    ...parseOptionalConcealedTiles(record, catalog),
  };
}

function parseOptionalConcealedTiles(
  record: Record<string, unknown>,
  catalog: TileCatalogMembership,
): { concealedTiles?: ConcealedTileWire[] } {
  const concealedTilesRaw = record['concealedTiles'];
  if (concealedTilesRaw === undefined || concealedTilesRaw === null) {
    return {};
  }
  const concealedTiles = parseConcealedTileWireArray(
    concealedTilesRaw,
    'player.concealedTiles',
    catalog,
  );
  const concealedCount = parseNumberField(record['concealedCount'], 'player.concealedCount');
  if (concealedTiles.length !== concealedCount) {
    throw new Error('player.concealedTiles length must match player.concealedCount');
  }
  return { concealedTiles };
}

function parseNumberField(raw: unknown, path: string): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    throw new Error(`${path} must be a number`);
  }
  return raw;
}

function parseDiscardPond(raw: unknown, catalog: TileCatalogMembership): Player['discards'] {
  if (!Array.isArray(raw)) throw new Error('player.discards must be an array');
  return raw.map((entry, index) => {
    const discardRecord = parseRecordOrThrow(entry, `player.discards[${index}] must be an object`);
    return {
      tile: parseWireTileIdInCatalog(discardRecord['tile'], `discards[${index}].tile`, catalog),
      tsumogiri: discardRecord['tsumogiri'] === true,
    };
  });
}
