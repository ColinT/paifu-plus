import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from '@paifu/tiles';
import type { WallBreak } from './wall-break.js';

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
 * counter) is what lets {@link drawReplacementTileFromWallBack} find the correct next tile from
 * the back without assuming anything about how the rest of the array is laid out.
 */
export type WallTile = {
  readonly tileId: TileId;
  readonly stackIndex: number;
  readonly positionInStack: WallTilePosition;
  /** Always true today (no dora-indicator reveal yet); forward-looking for that feature. */
  readonly isConcealed: boolean;
};

/**
 * The live wall a kyoku draws from. This ruleset has no separate dead wall (see
 * `draw-discard-wall.ts`'s "one live wall only") — kan replacement tiles are drawn from the back
 * of this same wall via {@link drawReplacementTileFromWallBack}.
 */
export type Wall = {
  /**
   * Where the dice roll broke the combined wall ring — an intrinsic physical fact about this
   * wall, not a generic turn-phase field.
   */
  readonly wallBreak: WallBreak;
  readonly liveWallTiles: readonly WallTile[];
};

export function createWall(canonicalTileIds: readonly TileId[], wallBreak: WallBreak): Wall {
  return {
    wallBreak,
    liveWallTiles: canonicalTileIds.map((tileId, canonicalIndex) => ({
      tileId,
      stackIndex: Math.floor(canonicalIndex / WALL_TILES_PER_STACK),
      positionInStack:
        canonicalIndex % WALL_TILES_PER_STACK === 0
          ? WallTilePosition.Top
          : WallTilePosition.Bottom,
      isConcealed: true,
    })),
  };
}

export function getWallLiveTileIds(wall: Wall): readonly TileId[] {
  return wall.liveWallTiles.map((wallTile) => wallTile.tileId);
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

/** Draw `count` tiles from the front of the live wall. Returns drawn tiles and the updated wall. */
export function drawFromWall(wall: Wall, count: number): { drawn: TileId[]; wall: Wall } {
  if (count > wall.liveWallTiles.length) throw new Error('wall underflow');
  return {
    drawn: wall.liveWallTiles.slice(0, count).map((wallTile) => wallTile.tileId),
    wall: { ...wall, liveWallTiles: wall.liveWallTiles.slice(count) },
  };
}

/**
 * Draws a kan's replacement tile from the back of the live wall: find the highest `stackIndex`
 * still present, and take its top tile — or its bottom tile if the top is already gone. Searches
 * for the stack by value rather than assuming it sits at a fixed array position (e.g. the last or
 * second-to-last entry), so this stays correct regardless of how the rest of the array is ordered.
 */
export function drawReplacementTileFromWallBack(wall: Wall): { drawn: TileId; wall: Wall } {
  const liveWallTiles = wall.liveWallTiles;
  if (liveWallTiles.length === 0) {
    throw new Error('wall underflow for kan replacement draw');
  }
  const highestStackIndex = Math.max(...liveWallTiles.map((wallTile) => wallTile.stackIndex));
  const topTileIndex = liveWallTiles.findIndex(
    (wallTile) =>
      wallTile.stackIndex === highestStackIndex &&
      wallTile.positionInStack === WallTilePosition.Top,
  );
  const removalIndex =
    topTileIndex >= 0
      ? topTileIndex
      : liveWallTiles.findIndex((wallTile) => wallTile.stackIndex === highestStackIndex);
  const drawnWallTile = liveWallTiles[removalIndex]!;
  return {
    drawn: drawnWallTile.tileId,
    wall: {
      ...wall,
      liveWallTiles: [
        ...liveWallTiles.slice(0, removalIndex),
        ...liveWallTiles.slice(removalIndex + 1),
      ],
    },
  };
}
