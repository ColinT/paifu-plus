/** How the ruleset partitions the wall after the deal (live draws vs dead-wall / dora). */
export enum MatchWallPolicyKind {
  /** Full remaining ring is drawable; kan replacements come from the physical back of the wall. */
  NoDeadWall = 'noDeadWall',
  /** Standard four-player riichi: trailing fourteen tiles are the dead wall (dora, rinshan). */
  RiichiFourteenTileDeadWall = 'riichiFourteenTileDeadWall',
}

export const RIICHI_DEAD_WALL_TILE_COUNT = 14;

export function getDeadWallTileCountForWallPolicy(wallPolicy: MatchWallPolicyKind): number {
  switch (wallPolicy) {
    case MatchWallPolicyKind.NoDeadWall:
      return 0;
    case MatchWallPolicyKind.RiichiFourteenTileDeadWall:
      return RIICHI_DEAD_WALL_TILE_COUNT;
  }
}
