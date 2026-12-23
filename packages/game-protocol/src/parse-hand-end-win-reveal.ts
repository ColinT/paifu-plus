import { parseBooleanOrThrow, parseRecordOrThrow, stringEnumAllowedList } from '@paifu/parse';
import type { Meld } from './meld.js';
import { parsePlayerMelds } from './parse-player.js';
import { parseOriginalSeat } from './parse-original-seat.js';
import { OriginalSeat } from './original-seat.js';
import { parseWireTileIdInCatalog, type TileCatalogMembership } from './parse-tile-id.js';
import { TileId } from '@paifu/tiles';

export type HandEndWinReveal = {
  readonly originalSeat: OriginalSeat;
  /** Full winning concealed tiles (all shown). */
  readonly concealedTileIds: readonly TileId[];
  readonly melds: readonly Meld[];
  readonly winningTileId: TileId;
  readonly isWinningTileFromDraw: boolean;
};

export function parseHandEndWinRevealInCatalog(
  raw: unknown,
  index: number,
  catalog: TileCatalogMembership,
): HandEndWinReveal {
  const record = parseRecordOrThrow(raw, `handEnd.winReveals[${index}] must be an object`);
  const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
  const tileIdsAllowed = stringEnumAllowedList(TileId);
  const concealedRaw = record['concealedTileIds'];
  if (!Array.isArray(concealedRaw)) {
    throw new Error(`handEnd.winReveals[${index}].concealedTileIds must be an array`);
  }
  const concealedTileIds = concealedRaw.map((entry, tileIndex) =>
    parseWireTileIdInCatalog(
      entry,
      catalog,
      `handEnd.winReveals[${index}].concealedTileIds[${tileIndex}] must be one of: ${tileIdsAllowed}`,
      (tileId) =>
        `handEnd.winReveals[${index}].concealedTileIds[${tileIndex}] id "${tileId}" is not in snapshot.tileCatalog`,
    ),
  );
  return {
    originalSeat: parseOriginalSeat(
      record['originalSeat'],
      `handEnd.winReveals[${index}].originalSeat must be one of: ${originalSeatsAllowed}`,
    ),
    concealedTileIds,
    melds: parsePlayerMelds(record['melds'], catalog, tileIdsAllowed),
    winningTileId: parseWireTileIdInCatalog(
      record['winningTileId'],
      catalog,
      `handEnd.winReveals[${index}].winningTileId must be one of: ${tileIdsAllowed}`,
      (tileId) =>
        `handEnd.winReveals[${index}].winningTileId id "${tileId}" is not in snapshot.tileCatalog`,
    ),
    isWinningTileFromDraw: parseBooleanOrThrow(
      record['isWinningTileFromDraw'],
      `handEnd.winReveals[${index}].isWinningTileFromDraw must be a boolean`,
    ),
  };
}

export function parseHandEndWinRevealsInCatalog(
  raw: unknown,
  catalog: TileCatalogMembership,
): HandEndWinReveal[] {
  if (raw === undefined) {
    return [];
  }
  if (!Array.isArray(raw)) {
    throw new Error('handEnd.winReveals must be an array');
  }
  return raw.map((entry, index) => parseHandEndWinRevealInCatalog(entry, index, catalog));
}
