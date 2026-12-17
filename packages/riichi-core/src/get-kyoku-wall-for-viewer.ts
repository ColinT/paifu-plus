import {
  ConcealedTileVisibility,
  WallTileStackPosition,
  type KyokuWall,
  type KyokuWallBreak,
  type KyokuWallTile,
} from '@paifu/game-protocol';
import { WallTilePosition, type Wall } from './wall.js';
import type { WallBreak } from './wall-break.js';
import type { OriginalSeat } from './seats/original-seat.js';

function getKyokuWallBreakForWire(wallBreak: WallBreak): KyokuWallBreak {
  return {
    brokenOriginalSeat: wallBreak.brokenOriginalSeat,
    stackIndexFromPlayerRight: wallBreak.stackIndexFromPlayerRight,
  };
}

function getWallTileStackPositionForWire(positionInStack: WallTilePosition): WallTileStackPosition {
  if (positionInStack === WallTilePosition.Top) {
    return WallTileStackPosition.Top;
  }
  if (positionInStack === WallTilePosition.Bottom) {
    return WallTileStackPosition.Bottom;
  }
  throw new Error(`wall tile position ${String(positionInStack)} is not supported on wire`);
}

function getKyokuWallTileForViewer(
  wallTile: Wall['orderedTiles'][number],
  _viewerOriginalSeat: OriginalSeat | null,
): KyokuWallTile {
  return {
    stackIndex: wallTile.stackIndex,
    positionInStack: getWallTileStackPositionForWire(wallTile.positionInStack),
    isDeadWall: wallTile.isDeadWall,
    tile: wallTile.isConcealed
      ? { kind: ConcealedTileVisibility.Hidden }
      : { kind: ConcealedTileVisibility.Shown, tileId: wallTile.tileId },
  };
}

/**
 * Kernel {@link Wall} exported for `match_snapshot.kyoku.wall`: same `wallBreak` and draw-order
 * `orderedTiles`, with {@link ConcealedTileWire} hiding identities this viewer may not know.
 */
export function getKyokuWallForViewer(
  wall: Wall,
  viewerOriginalSeat: OriginalSeat | null,
): KyokuWall {
  return {
    wallBreak: getKyokuWallBreakForWire(wall.wallBreak),
    orderedTiles: wall.orderedTiles.map((wallTile) =>
      getKyokuWallTileForViewer(wallTile, viewerOriginalSeat),
    ),
  };
}
