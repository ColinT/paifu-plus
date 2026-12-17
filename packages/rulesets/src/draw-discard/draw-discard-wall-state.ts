import type { TileId } from '@paifu/tiles';
import {
  getDeadWallTileCountForWallPolicy,
  getWallDeadWallTileIds,
  refreshDeadWallFlags,
  type KyokuState,
  type MatchRuleset,
  type Wall,
} from '@paifu/riichi-core';

export function getDeadWallTileCountForRuleset(ruleset: MatchRuleset): number {
  return getDeadWallTileCountForWallPolicy(ruleset.wallPolicy);
}

export function getDeadWallTileIdsForWall(wall: Wall, ruleset: MatchRuleset): TileId[] {
  const deadWallTileCount = getDeadWallTileCountForRuleset(ruleset);
  return [...getWallDeadWallTileIds(wall, deadWallTileCount)];
}

export function withWallAndDeadWallSynced(
  state: KyokuState,
  wall: Wall,
  ruleset: MatchRuleset,
): KyokuState {
  const deadWallTileCount = getDeadWallTileCountForRuleset(ruleset);
  const wallWithDeadFlags =
    deadWallTileCount > 0 ? refreshDeadWallFlags(wall, deadWallTileCount) : wall;
  return {
    ...state,
    wall: wallWithDeadFlags,
    deadWallTileIds: getDeadWallTileIdsForWall(wallWithDeadFlags, ruleset),
  };
}
