import {
  getLiveWallTileCount,
  RIICHI_DEAD_WALL_TILE_COUNT,
  type RulesetSpecialWallSlots,
  type Wall,
} from '@paifu/riichi-core';
import { RIICHI_DEAD_WALL_SLOTS_FROM_LIVE_WALL_SIDE } from './riichi-dead-wall-layout.js';

function withOrderedTiles(wall: Wall, orderedTiles: Wall['orderedTiles']): Wall {
  return { wallBreak: wall.wallBreak, orderedTiles };
}

/** Rewrites trailing dead-wall tiles' perimeter `stackIndex` / `positionInStack` from frozen slot map. */
export function applyRiichiDeadWallPerimeterLayoutToWall(
  wall: Wall,
  rulesetSpecialWallSlots: RulesetSpecialWallSlots,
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
    const deadSegmentIndex = orderedIndex - liveCount;
    if (deadSegmentIndex >= deadWallTileCount) {
      return wallTile;
    }
    const slotKey = RIICHI_DEAD_WALL_SLOTS_FROM_LIVE_WALL_SIDE[deadSegmentIndex];
    const stackPosition = slotKey === undefined ? undefined : rulesetSpecialWallSlots[slotKey];
    if (stackPosition === undefined) {
      return wallTile;
    }
    return {
      ...wallTile,
      stackIndex: stackPosition.stackIndex,
      positionInStack: stackPosition.positionInStack,
      isDeadWall: true,
    };
  });
  return withOrderedTiles(wall, next);
}
