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
  /** Perimeter stack on the four-wall ring (0 .. stacksPerSide×4−1), stable across rotation and draws. */
  readonly stackIndex: number;
  readonly positionInStack: WallTilePosition;
  readonly isConcealed: boolean;
  readonly isDeadWall: boolean;
};

/**
 * Remaining wall tiles in draw order: live draws from the front; when the ruleset defines a dead
 * wall, it is always the trailing {@link getDeadWallTileCountForWallPolicy} tiles of this sequence.
 */
export type Wall = {
  readonly wallBreak: WallBreak;
  readonly orderedTiles: readonly WallTile[];
};

export function mapShuffledTileIdsToCanonicalWallTiles(tileIds: readonly TileId[]): WallTile[] {
  return tileIds.map((tileId, canonicalIndex) => ({
    tileId,
    stackIndex: Math.floor(canonicalIndex / WALL_TILES_PER_STACK),
    positionInStack:
      canonicalIndex % WALL_TILES_PER_STACK === 0 ? WallTilePosition.Top : WallTilePosition.Bottom,
    isConcealed: true,
    isDeadWall: false,
  }));
}

function mapTileIdsToWallTiles(tileIds: readonly TileId[]): WallTile[] {
  return mapShuffledTileIdsToCanonicalWallTiles(tileIds);
}

export function createWall(canonicalTileIds: readonly TileId[], wallBreak: WallBreak): Wall {
  return {
    wallBreak,
    orderedTiles: mapTileIdsToWallTiles(canonicalTileIds),
  };
}

export function createWallFromOrderedWallTiles(
  orderedTiles: readonly WallTile[],
  wallBreak: WallBreak,
): Wall {
  return { wallBreak, orderedTiles };
}

/** Last `deadWallTileCount` tiles in draw order are the dead wall; all others are live. */
export function refreshDeadWallFlags(wall: Wall, deadWallTileCount: number): Wall {
  if (deadWallTileCount === 0) {
    const cleared = wall.orderedTiles.map((wallTile) =>
      wallTile.isDeadWall ? { ...wallTile, isDeadWall: false } : wallTile,
    );
    return withOrderedTiles(wall, cleared);
  }
  const liveCount = Math.max(0, wall.orderedTiles.length - deadWallTileCount);
  const next = wall.orderedTiles.map((wallTile, index) => {
    const isDeadWall = index >= liveCount;
    if (wallTile.isDeadWall === isDeadWall) {
      return wallTile;
    }
    return { ...wallTile, isDeadWall };
  });
  return withOrderedTiles(wall, next);
}

export function getWallTileAtPerimeterStack(
  wall: Wall,
  perimeterStackIndex: number,
  positionInStack: WallTilePosition,
): WallTile | undefined {
  return wall.orderedTiles.find(
    (wallTile) =>
      wallTile.stackIndex === perimeterStackIndex && wallTile.positionInStack === positionInStack,
  );
}

export function getLiveWallTileCount(wall: Wall, deadWallTileCount: number): number {
  if (deadWallTileCount === 0) {
    return wall.orderedTiles.length;
  }
  const hasDeadFlags = wall.orderedTiles.some((wallTile) => wallTile.isDeadWall);
  if (hasDeadFlags) {
    return wall.orderedTiles.filter((wallTile) => !wallTile.isDeadWall).length;
  }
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
  const flagged = wall.orderedTiles.filter((wallTile) => wallTile.isDeadWall);
  if (flagged.length === deadWallTileCount) {
    return flagged;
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
  const nextWall = withOrderedTiles(wall, nextOrderedTiles);
  return {
    drawn: wall.orderedTiles.slice(0, count).map((wallTile) => wallTile.tileId),
    wall: deadWallTileCount > 0 ? refreshDeadWallFlags(nextWall, deadWallTileCount) : nextWall,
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
  return drawDeadWallTileAtOrderedIndex(wall, liveCount, deadWallTileCount);
}

/**
 * Rinshan draw of the dead-wall tile at `rinshanIndex` (draw-order index, inside the dead segment).
 * The last live tile replenishes the end of the dead segment, so the dead wall stays full.
 */
export function drawDeadWallTileAtOrderedIndex(
  wall: Wall,
  rinshanIndex: number,
  deadWallTileCount: number,
): { drawn: TileId; wall: Wall } {
  const liveCount = getLiveWallTileCount(wall, deadWallTileCount);
  if (rinshanIndex < liveCount || rinshanIndex >= wall.orderedTiles.length) {
    throw new Error('rinshan index is outside the dead-wall segment');
  }
  const drawnWallTile = wall.orderedTiles[rinshanIndex]!;
  const liveTiles = wall.orderedTiles.slice(0, liveCount);
  const remainingDeadTiles = wall.orderedTiles
    .slice(liveCount)
    .filter((_wallTile, deadIndex) => liveCount + deadIndex !== rinshanIndex);
  // Dead wall stays fourteen tiles: the last live tile joins the *end* of the dead segment, so the
  // next rinshan is still the next tile in the original dead-wall order (not that live tile).
  const replenishmentTile = liveTiles.pop();
  const nextOrderedTiles =
    replenishmentTile === undefined
      ? [...remainingDeadTiles]
      : [...liveTiles, ...remainingDeadTiles, { ...replenishmentTile, isDeadWall: true }];
  const nextWall = withOrderedTiles(wall, nextOrderedTiles);
  return {
    drawn: drawnWallTile.tileId,
    wall: refreshDeadWallFlags(nextWall, deadWallTileCount),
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
  const nextWall = withOrderedTiles(wall, [
    ...orderedTiles.slice(0, removalIndex),
    ...orderedTiles.slice(removalIndex + 1),
  ]);
  return {
    drawn: drawnWallTile.tileId,
    wall: nextWall,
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

export function getOrderedIndexOfWallTileId(wall: Wall, tileId: TileId): number {
  return wall.orderedTiles.findIndex((wallTile) => wallTile.tileId === tileId);
}

/** Draw-order index for the physical stack layer (unique; tile ids repeat in the wall). */
export function getOrderedIndexOfWallTileAtPerimeterStack(
  wall: Wall,
  perimeterStackIndex: number,
  positionInStack: WallTilePosition,
): number {
  return wall.orderedTiles.findIndex(
    (wallTile) =>
      wallTile.stackIndex === perimeterStackIndex && wallTile.positionInStack === positionInStack,
  );
}
