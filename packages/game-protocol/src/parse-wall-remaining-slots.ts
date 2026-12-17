import {
  parseBooleanOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { ConcealedTileVisibility } from './concealed-tile-visibility.js';
import { parseConcealedTileWire } from './concealed-tile-wire.js';
import { parseWireTileIdInCatalog, type TileCatalogMembership } from './parse-tile-id.js';
import { TileId } from '@paifu/tiles';
import { WallTileStackPosition } from './wall-tile-stack-position.js';
import type { WallRemainingSlotWire } from './wall-remaining-slot-wire.js';

export function parseKyokuRemainingWallSlots(
  raw: unknown,
  catalog: TileCatalogMembership,
): readonly WallRemainingSlotWire[] {
  if (raw === undefined) {
    return [];
  }
  if (!Array.isArray(raw)) {
    throw new Error('kyoku.remainingWallSlots must be an array');
  }
  const tileIdsAllowed = stringEnumAllowedList(TileId);
  const kindAllowed = stringEnumAllowedList(ConcealedTileVisibility);
  const positionAllowed = stringEnumAllowedList(WallTileStackPosition);
  return raw.map((entry, index) => {
    const record = parseRecordOrThrow(
      entry,
      `kyoku.remainingWallSlots[${index}] must be an object`,
    );
    const tile = parseConcealedTileWire(
      record['tile'],
      catalog,
      `kyoku.remainingWallSlots[${index}].tile must be an object`,
      `kyoku.remainingWallSlots[${index}].tile.kind must be one of: ${kindAllowed}`,
      `kyoku.remainingWallSlots[${index}].tile.tileId must be one of: ${tileIdsAllowed}`,
      (tileId) =>
        `kyoku.remainingWallSlots[${index}].tile.tileId id "${tileId}" is not in snapshot.tileCatalog`,
    );
    return {
      perimeterStackIndex: parseNumberOrThrow(
        record['perimeterStackIndex'],
        `kyoku.remainingWallSlots[${index}].perimeterStackIndex must be a number`,
      ),
      positionInStack: parseStringFromEnumOrThrow(
        record['positionInStack'],
        WallTileStackPosition,
        `kyoku.remainingWallSlots[${index}].positionInStack must be one of: ${positionAllowed}`,
      ),
      isDeadWall: parseBooleanOrThrow(
        record['isDeadWall'],
        `kyoku.remainingWallSlots[${index}].isDeadWall must be a boolean`,
      ),
      tile,
    };
  });
}
