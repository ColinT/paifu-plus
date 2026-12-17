import {
  getLiveWallTileCount,
  RIICHI_DEAD_WALL_TILE_COUNT,
  type Wall,
  type WallBreak,
} from '@paifu/riichi-core';
import {
  getPerimeterStackIndexForDeadWallLayoutOrdinal,
  getWallTilePositionForDeadWallLayoutOrdinal,
} from './riichi-dead-wall-layout.js';

function withOrderedTiles(wall: Wall, orderedTiles: Wall['orderedTiles']): Wall {
  return { wallBreak: wall.wallBreak, orderedTiles };
}

/** Rewrites trailing dead-wall tiles' perimeter `stackIndex` / `positionInStack` from wall-break geometry. */
export function applyRiichiDeadWallPerimeterLayoutToWall(
  wall: Wall,
  wallBreak: WallBreak,
  stacksPerSide: number,
  deadWallTileCount: number = RIICHI_DEAD_WALL_TILE_COUNT,
): Wall {
  if (deadWallTileCount === 0) {
    return wall;
  }
  const liveCount = getLiveWallTileCount(wall, deadWallTileCount);
  const next = wall.orderedTiles.map((wallTile, orderedIndex) => {
    if (orderedIndex < liveCount) {
      return wallTile;
    }
    const layoutOrdinal = orderedIndex - liveCount;
    if (layoutOrdinal >= deadWallTileCount) {
      return wallTile;
    }
    return {
      ...wallTile,
      stackIndex: getPerimeterStackIndexForDeadWallLayoutOrdinal(
        layoutOrdinal,
        wallBreak,
        stacksPerSide,
      ),
      positionInStack: getWallTilePositionForDeadWallLayoutOrdinal(layoutOrdinal),
      isDeadWall: true,
    };
  });
  return withOrderedTiles(wall, next);
}
