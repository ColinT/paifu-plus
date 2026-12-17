import {
  parseBooleanOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { parseOriginalSeat } from './parse-original-seat.js';
import { OriginalSeat } from './original-seat.js';
import { TileId } from '@paifu/tiles';
import { ConcealedTileVisibility } from './concealed-tile-visibility.js';
import { parseConcealedTileWire } from './concealed-tile-wire.js';
import { parseWireTileIdInCatalog, type TileCatalogMembership } from './parse-tile-id.js';
import type { KyokuWall, KyokuWallBreak, KyokuWallTile } from './kyoku-wall.js';
import { WallTileStackPosition } from './wall-tile-stack-position.js';

export function parseKyokuWallBreak(raw: unknown, originalSeatsAllowed: string): KyokuWallBreak {
  const wallBreakRecord = parseRecordOrThrow(raw, 'kyoku.wall.wallBreak must be an object');
  return {
    brokenOriginalSeat: parseOriginalSeat(
      wallBreakRecord['brokenOriginalSeat'],
      `kyoku.wall.wallBreak.brokenOriginalSeat must be one of: ${originalSeatsAllowed}`,
    ),
    stackIndexFromPlayerRight: parseNumberOrThrow(
      wallBreakRecord['stackIndexFromPlayerRight'],
      'kyoku.wall.wallBreak.stackIndexFromPlayerRight must be a number',
    ),
  };
}

function parseKyokuWallTile(
  raw: unknown,
  index: number,
  catalog: TileCatalogMembership,
  kindAllowed: string,
  tileIdsAllowed: string,
  positionAllowed: string,
): KyokuWallTile {
  const record = parseRecordOrThrow(raw, `kyoku.wall.orderedTiles[${index}] must be an object`);
  const tile = parseConcealedTileWire(
    record['tile'],
    catalog,
    `kyoku.wall.orderedTiles[${index}].tile must be an object`,
    `kyoku.wall.orderedTiles[${index}].tile.kind must be one of: ${kindAllowed}`,
    `kyoku.wall.orderedTiles[${index}].tile.tileId must be one of: ${tileIdsAllowed}`,
    (tileId) =>
      `kyoku.wall.orderedTiles[${index}].tile.tileId id "${tileId}" is not in snapshot.tileCatalog`,
  );
  return {
    stackIndex: parseNumberOrThrow(
      record['stackIndex'],
      `kyoku.wall.orderedTiles[${index}].stackIndex must be a number`,
    ),
    positionInStack: parseStringFromEnumOrThrow(
      record['positionInStack'],
      WallTileStackPosition,
      `kyoku.wall.orderedTiles[${index}].positionInStack must be one of: ${positionAllowed}`,
    ),
    isDeadWall: parseBooleanOrThrow(
      record['isDeadWall'],
      `kyoku.wall.orderedTiles[${index}].isDeadWall must be a boolean`,
    ),
    tile,
  };
}

export function parseKyokuWall(
  raw: unknown,
  catalog: TileCatalogMembership,
  originalSeatsAllowed: string,
): KyokuWall {
  const wallRecord = parseRecordOrThrow(raw, 'kyoku.wall must be an object');
  const orderedTilesRaw = wallRecord['orderedTiles'];
  if (!Array.isArray(orderedTilesRaw)) {
    throw new Error('kyoku.wall.orderedTiles must be an array');
  }
  const tileIdsAllowed = stringEnumAllowedList(TileId);
  const kindAllowed = stringEnumAllowedList(ConcealedTileVisibility);
  const positionAllowed = stringEnumAllowedList(WallTileStackPosition);
  const orderedTiles = orderedTilesRaw.map((entry, index) =>
    parseKyokuWallTile(entry, index, catalog, kindAllowed, tileIdsAllowed, positionAllowed),
  );
  return {
    wallBreak: parseKyokuWallBreak(wallRecord['wallBreak'], originalSeatsAllowed),
    orderedTiles,
  };
}
