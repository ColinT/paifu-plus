import type { TileId } from '@paifu/tiles';
import {
  getDeadWallTileCountForWallPolicy,
  getWallDeadWallTileIds,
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
  return {
    ...state,
    wall,
    deadWallTileIds: getDeadWallTileIdsForWall(wall, ruleset),
  };
}
