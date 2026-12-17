import {
  ConcealedTileVisibility,
  WallTileStackPosition,
  type WallRemainingSlotWire,
} from '@paifu/game-protocol';
import { WallTilePosition, type Wall } from './wall.js';

function getWallTileStackPositionForWire(positionInStack: WallTilePosition): WallTileStackPosition {
  if (positionInStack === WallTilePosition.Top) {
    return WallTileStackPosition.Top;
  }
  if (positionInStack === WallTilePosition.Bottom) {
    return WallTileStackPosition.Bottom;
  }
  throw new Error(`wall tile position ${String(positionInStack)} is not supported on wire`);
}

/**
 * Snapshot of {@link Wall.orderedTiles} for table rendering: physical stack + layer,
 * {@link isDeadWall}, and per-tile concealment (`isConcealed` → hidden vs shown tile id).
 */
export function getKyokuRemainingWallSlotsForViewer(wall: Wall): readonly WallRemainingSlotWire[] {
  return wall.orderedTiles.map((wallTile) => ({
    perimeterStackIndex: wallTile.stackIndex,
    positionInStack: getWallTileStackPositionForWire(wallTile.positionInStack),
    isDeadWall: wallTile.isDeadWall,
    tile: wallTile.isConcealed
      ? { kind: ConcealedTileVisibility.Hidden }
      : { kind: ConcealedTileVisibility.Shown, tileId: wallTile.tileId },
  }));
}
