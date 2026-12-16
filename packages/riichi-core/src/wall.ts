import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from '@paifu/tiles';
import type { WallBreak } from './wall-break.js';
import {
  getDeadWallTileCountForWallPolicy,
  type MatchWallPolicyKind,
} from './match-wall-policy-kind.js';

export function shuffleWall(wallTileIds: readonly TileId[], random: () => number): TileId[] {
  const next = wallTileIds.slice();
  for (let shuffleIndex = next.length - 1; shuffleIndex > 0; shuffleIndex--) {
    const swapIndex = Math.floor(random() * (shuffleIndex + 1));
    [next[shuffleIndex], next[swapIndex]] = [next[swapIndex], next[shuffleIndex]];
  }
  return next;
}

/** Physical position of a tile within its two-tile wall stack. */
export enum WallTilePosition {
  Top = 'top',
  Bottom = 'bottom',
}

/** Two tiles per physical wall stack (top + bottom). */
const WALL_TILES_PER_STACK = 2;

/**
 * A single tile still in the wall, with the physical stack position it occupies. Carrying this on
 * the tile itself (rather than inferring top/bottom from array position or a separate draw
 * counter) is what lets rinshan and legacy back-draw find the correct tile without assuming a
 * fixed array tail layout.
 */
export type WallTile = {
  readonly tileId: TileId;
  readonly stackIndex: number;
  readonly positionInStack: WallTilePosition;
  readonly isConcealed: boolean;
};

/**
 * Remaining wall tiles in draw order: live draws from the front; when the ruleset defines a dead
 * wall, it is always the trailing {@link getDeadWallTileCountForWallPolicy} tiles of this sequence.
 */
export type Wall = {
  readonly wallBreak: WallBreak;
  readonly orderedTiles: readonly WallTile[];
};

function mapTileIdsToWallTiles(tileIds: readonly TileId[]): WallTile[] {
  return tileIds.map((tileId, canonicalIndex) => ({
    tileId,
    stackIndex: Math.floor(canonicalIndex / WALL_TILES_PER_STACK),
    positionInStack:
      canonicalIndex % WALL_TILES_PER_STACK === 0 ? WallTilePosition.Top : WallTilePosition.Bottom,
    isConcealed: true,
  }));
}

export function createWall(canonicalTileIds: readonly TileId[], wallBreak: WallBreak): Wall {
  return {
    wallBreak,
    orderedTiles: mapTileIdsToWallTiles(canonicalTileIds),
  };
}

export function getLiveWallTileCount(wall: Wall, deadWallTileCount: number): number {
  return Math.max(0, wall.orderedTiles.length - deadWallTileCount);
}

export function getWallLiveTileIds(wall: Wall, deadWallTileCount = 0): readonly TileId[] {
  const liveEnd = getLiveWallTileCount(wall, deadWallTileCount);
  return wall.orderedTiles.slice(0, liveEnd).map((wallTile) => wallTile.tileId);
}

export function getWallDeadWallTileIds(wall: Wall, deadWallTileCount: number): readonly TileId[] {
  if (deadWallTileCount === 0) {
    return [];
  }
  return getWallDeadWallSegmentTiles(wall, deadWallTileCount).map((wallTile) => wallTile.tileId);
}

/** Dead-wall segment tiles in draw order (live wall is never included). */
export function getWallDeadWallSegmentTiles(
  wall: Wall,
  deadWallTileCount: number,
): readonly WallTile[] {
  if (deadWallTileCount === 0) {
    return [];
  }
  const liveCount = getLiveWallTileCount(wall, deadWallTileCount);
  return wall.orderedTiles.slice(liveCount, liveCount + deadWallTileCount);
}

export function getWallOrderedTileIds(wall: Wall): readonly TileId[] {
  return wall.orderedTiles.map((wallTile) => wallTile.tileId);
}

export function getDeadWallTileCountForRulesetWallPolicy(wallPolicy: MatchWallPolicyKind): number {
  return getDeadWallTileCountForWallPolicy(wallPolicy);
}

/**
 * Sorts concealed tiles by catalog order. With {@link separatedDrawTileId}, only
 * `concealedBodyTileIds` is sorted and the draw (tsumo) tile is placed after — the usual
 * full-hand layout.
 */
export function sortHand(
  catalog: TileCatalog,
  concealedBodyTileIds: readonly TileId[],
  separatedDrawTileId?: TileId,
): TileId[] {
  const sortedBody = concealedBodyTileIds
    .slice()
    .sort((left, right) => catalog.compare(left, right));
  if (separatedDrawTileId === undefined) {
    return sortedBody;
  }
  return [...sortedBody, separatedDrawTileId];
}

function withOrderedTiles(wall: Wall, orderedTiles: readonly WallTile[]): Wall {
  return { ...wall, orderedTiles };
}

/** Draw `count` tiles from the front of the live segment (never from the dead-wall tail). */
export function drawFromWall(
  wall: Wall,
  count: number,
  deadWallTileCount = 0,
): { drawn: TileId[]; wall: Wall } {
  const liveCount = getLiveWallTileCount(wall, deadWallTileCount);
  if (count > liveCount) {
    throw new Error('wall underflow');
  }
  const nextOrderedTiles = [
    ...wall.orderedTiles.slice(count, liveCount),
    ...wall.orderedTiles.slice(liveCount),
  ];
  return {
    drawn: wall.orderedTiles.slice(0, count).map((wallTile) => wallTile.tileId),
    wall: withOrderedTiles(wall, nextOrderedTiles),
  };
}

/** Rinshan: first tile of the dead-wall segment (adjacent to the live wall). */
export function drawRinshanTileFromWall(
  wall: Wall,
  deadWallTileCount: number,
): { drawn: TileId; wall: Wall } {
  if (deadWallTileCount === 0) {
    return drawReplacementTileFromWallBack(wall);
  }
  const liveCount = getLiveWallTileCount(wall, deadWallTileCount);
  if (liveCount + deadWallTileCount !== wall.orderedTiles.length) {
    throw new Error('wall dead-wall segment size mismatch');
  }
  const rinshanIndex = liveCount;
  const drawnWallTile = wall.orderedTiles[rinshanIndex]!;
  const nextOrderedTiles = [
    ...wall.orderedTiles.slice(0, rinshanIndex),
    ...wall.orderedTiles.slice(rinshanIndex + 1),
  ];
  return {
    drawn: drawnWallTile.tileId,
    wall: withOrderedTiles(wall, nextOrderedTiles),
  };
}

/**
 * Legacy no-dead-wall kan draw: highest `stackIndex` still present, top tile first. Only used when
 * {@link MatchWallPolicyKind.NoDeadWall} is active.
 */
export function drawReplacementTileFromWallBack(wall: Wall): { drawn: TileId; wall: Wall } {
  const orderedTiles = wall.orderedTiles;
  if (orderedTiles.length === 0) {
    throw new Error('wall underflow for kan replacement draw');
  }
  const highestStackIndex = Math.max(...orderedTiles.map((wallTile) => wallTile.stackIndex));
  const topTileIndex = orderedTiles.findIndex(
    (wallTile) =>
      wallTile.stackIndex === highestStackIndex &&
      wallTile.positionInStack === WallTilePosition.Top,
  );
  const removalIndex =
    topTileIndex >= 0
      ? topTileIndex
      : orderedTiles.findIndex((wallTile) => wallTile.stackIndex === highestStackIndex);
  const drawnWallTile = orderedTiles[removalIndex]!;
  return {
    drawn: drawnWallTile.tileId,
    wall: withOrderedTiles(wall, [
      ...orderedTiles.slice(0, removalIndex),
      ...orderedTiles.slice(removalIndex + 1),
    ]),
  };
}

export function drawKanReplacementTile(
  wall: Wall,
  wallPolicy: MatchWallPolicyKind,
): { drawn: TileId; wall: Wall } {
  const deadWallTileCount = getDeadWallTileCountForWallPolicy(wallPolicy);
  if (deadWallTileCount === 0) {
    return drawReplacementTileFromWallBack(wall);
  }
  return drawRinshanTileFromWall(wall, deadWallTileCount);
}

/** Marks a wall tile face-up (dora / kan-dora indicator). */
export function revealWallTileAtOrderedIndex(wall: Wall, orderedIndex: number): Wall {
  const orderedTiles = wall.orderedTiles.map((wallTile, index) => {
    if (index !== orderedIndex) {
      return wallTile;
    }
    return { ...wallTile, isConcealed: false };
  });
  return withOrderedTiles(wall, orderedTiles);
}

export function getOrderedIndexOfDeadWallTile(
  wall: Wall,
  deadWallTileCount: number,
  deadWallIndex: number,
): number {
  const liveCount = getLiveWallTileCount(wall, deadWallTileCount);
  return liveCount + deadWallIndex;
}
