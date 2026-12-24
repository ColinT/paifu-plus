import { getExpectedMeldTileCount, getExpectedMeldedTileOriginCounts, type Meld } from './meld.js';
import { MeldKind } from './meld-kind.js';
import { MeldedTileOrigin, parseMeldedTile, type MeldedTile } from './melded-tile.js';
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
import { PlayerRiichiDeclaration } from './player-riichi-declaration.js';

/** One seated player on `match_snapshot`. */
export type Player = {
  readonly originalSeat: OriginalSeat;
  readonly playerId: string;
  readonly displayName: string;
  readonly score: number;
  readonly riichiDeclaration: PlayerRiichiDeclaration;
  readonly melds: readonly Meld[];
  readonly discards: readonly { readonly tileId: TileId; readonly isTsumogiri: boolean }[];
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
    riichiDeclaration: parseStringFromEnumOrThrow(
      record['riichiDeclaration'],
      PlayerRiichiDeclaration,
      `player.riichiDeclaration must be one of: ${stringEnumAllowedList(PlayerRiichiDeclaration)}`,
    ),
    melds: parsePlayerMelds(record['melds'], catalog, tileIdsAllowed),
    discards: parseDiscardPond(record['discards'], catalog, tileIdsAllowed),
    concealedCount: parseNumberOrThrow(
      record['concealedCount'],
      'player.concealedCount must be a number',
    ),
    ...parseOptionalConcealedTiles(record, catalog, tileIdsAllowed),
  };
}

export function parsePlayerMelds(
  raw: unknown,
  catalog: TileCatalogMembership,
  tileIdsAllowed: string,
): readonly Meld[] {
  if (!Array.isArray(raw)) {
    throw new Error('player.melds must be an array');
  }
  const meldKindsAllowed = stringEnumAllowedList(MeldKind);
  const meldedTileOriginsAllowed = stringEnumAllowedList(MeldedTileOrigin);
  const concealedTileKindsAllowed = stringEnumAllowedList(ConcealedTileVisibility);
  return raw.map((entry, meldIndex) => {
    const meldRecord = parseRecordOrThrow(entry, `player.melds[${meldIndex}] must be an object`);
    const kind = parseStringFromEnumOrThrow(
      meldRecord['kind'],
      MeldKind,
      `player.melds[${meldIndex}].kind must be one of: ${meldKindsAllowed}`,
    );
    const tilesRaw = meldRecord['tiles'];
    if (!Array.isArray(tilesRaw)) {
      throw new Error(`player.melds[${meldIndex}].tiles must be an array`);
    }
    const expectedTileCount = getExpectedMeldTileCount(kind);
    if (tilesRaw.length !== expectedTileCount) {
      throw new Error(
        `player.melds[${meldIndex}].tiles must have length ${expectedTileCount} for kind "${kind}"`,
      );
    }
    const tiles = tilesRaw.map((tileEntry, tileIndex) =>
      parseMeldedTile(
        tileEntry,
        catalog,
        `player.melds[${meldIndex}].tiles[${tileIndex}] must be an object`,
        `player.melds[${meldIndex}].tiles[${tileIndex}].origin must be one of: ${meldedTileOriginsAllowed}`,
        `player.melds[${meldIndex}].tiles[${tileIndex}].concealedTile must be an object`,
        `player.melds[${meldIndex}].tiles[${tileIndex}].concealedTile.kind must be one of: ${concealedTileKindsAllowed}`,
        `player.melds[${meldIndex}].tiles[${tileIndex}].tileId must be one of: ${tileIdsAllowed}`,
        (tileId) =>
          `player.melds[${meldIndex}].tiles[${tileIndex}].tileId "${tileId}" is not in snapshot.tileCatalog`,
        `player.melds[${meldIndex}].tiles[${tileIndex}].isTsumogiri must be a boolean`,
        `player.melds[${meldIndex}].tiles[${tileIndex}].fromSeat must be a number`,
      ),
    );
    validateMeldedTileOriginCounts(kind, tiles, meldIndex);
    return { kind, tiles };
  });
}

/**
 * Every meld kind has a fixed composition of {@link MeldedTileOrigin}s (chi/pon are
 * 2×from-hand + 1×from-discard, etc. — see the {@link Meld} doc comment). Validating this once
 * here, at the wire boundary, means every downstream consumer of a parsed {@link Meld} can trust
 * its shape instead of re-checking (and silently dropping malformed data) deeper in the stack.
 */
function validateMeldedTileOriginCounts(
  kind: MeldKind,
  tiles: readonly MeldedTile[],
  meldIndex: number,
): void {
  const expectedCounts = getExpectedMeldedTileOriginCounts(kind);
  const actualCounts: Record<MeldedTileOrigin, number> = {
    [MeldedTileOrigin.FromHand]: 0,
    [MeldedTileOrigin.FromDiscard]: 0,
    [MeldedTileOrigin.Added]: 0,
  };
  for (const tile of tiles) {
    actualCounts[tile.origin] += 1;
  }
  for (const origin of Object.values(MeldedTileOrigin)) {
    if (actualCounts[origin] !== expectedCounts[origin]) {
      throw new Error(
        `player.melds[${meldIndex}].tiles must have exactly ${expectedCounts[origin]} tile(s) with origin "${origin}" for kind "${kind}"`,
      );
    }
  }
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
      `player.concealedTiles[${index}].tileId must be one of: ${tileIdsAllowed}`,
      (tileId) =>
        `player.concealedTiles[${index}].tileId "${tileId}" is not in snapshot.tileCatalog`,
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
      tileId: parseWireTileIdInCatalog(
        discardRecord['tileId'],
        catalog,
        `player.discards[${index}].tileId must be one of: ${tileIdsAllowed}`,
        (tileId) => `player.discards[${index}].tileId "${tileId}" is not in snapshot.tileCatalog`,
      ),
      isTsumogiri: parseBooleanOrThrow(
        discardRecord['isTsumogiri'],
        `player.discards[${index}].isTsumogiri must be a boolean`,
      ),
    };
  });
}
