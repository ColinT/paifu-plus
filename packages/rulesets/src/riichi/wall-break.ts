import { OriginalSeat, type WallBreak, type WallTile } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';

/** Two tiles per physical stack (top + bottom), standard for yonma live walls. */
export const WALL_TILES_PER_STACK = 2;

/**
 * Perimeter order the combined four-wall ring is physically laid out and consumed in (matches
 * `WALL_ORIGINAL_SEATS_IN_PERIMETER_DRAW_ORDER` in `@paifu/playcanvas-table`): East, North, West,
 * South, back to East.
 */
export const WALL_PERIMETER_ORIGINAL_SEATS: readonly OriginalSeat[] = [
  OriginalSeat.East,
  OriginalSeat.North,
  OriginalSeat.West,
  OriginalSeat.South,
];

/**
 * Counts `diceTotal` seats around {@link WALL_PERIMETER_ORIGINAL_SEATS} starting at the dealer to
 * find the broken wall, then counts `diceTotal` stacks from that wall's player-right end. The live
 * wall begins at the next stack after the one counted.
 */
export function computeWallBreak(
  dealerOriginalSeat: OriginalSeat,
  diceTotal: number,
  stacksPerSide: number,
): WallBreak {
  if (diceTotal <= 0) {
    throw new Error('diceTotal must be positive');
  }
  if (stacksPerSide <= 0) {
    throw new Error('stacksPerSide must be positive');
  }
  const dealerPerimeterIndex = WALL_PERIMETER_ORIGINAL_SEATS.indexOf(dealerOriginalSeat);
  if (dealerPerimeterIndex < 0) {
    throw new Error(`dealer seat ${dealerOriginalSeat} is not in wall perimeter order`);
  }
  const brokenPerimeterIndex =
    (dealerPerimeterIndex + diceTotal - 1) % WALL_PERIMETER_ORIGINAL_SEATS.length;
  const brokenOriginalSeat = WALL_PERIMETER_ORIGINAL_SEATS[brokenPerimeterIndex]!;
  const stackIndexFromPlayerRight = (diceTotal - 1) % stacksPerSide;
  return { brokenOriginalSeat, stackIndexFromPlayerRight };
}

/** Flattened perimeter stack index (0..stacksPerSide*4−1) of the wall-break stack (dice count endpoint). */
export function getBrokenWallStackPerimeterIndex(
  wallBreak: WallBreak,
  stacksPerSide: number,
): number {
  const brokenSideIndex = WALL_PERIMETER_ORIGINAL_SEATS.indexOf(wallBreak.brokenOriginalSeat);
  const perimeterStackCount = stacksPerSide * WALL_PERIMETER_ORIGINAL_SEATS.length;
  return (
    (brokenSideIndex * stacksPerSide + wallBreak.stackIndexFromPlayerRight) % perimeterStackCount
  );
}

/** Flattened perimeter stack index (0..stacksPerSide*4-1) of the first live stack after the break. */
export function getFirstLiveStackPerimeterIndex(
  wallBreak: WallBreak,
  stacksPerSide: number,
): number {
  const brokenSideIndex = WALL_PERIMETER_ORIGINAL_SEATS.indexOf(wallBreak.brokenOriginalSeat);
  const perimeterStackCount = stacksPerSide * WALL_PERIMETER_ORIGINAL_SEATS.length;
  return (
    (brokenSideIndex * stacksPerSide + wallBreak.stackIndexFromPlayerRight + 1) %
    perimeterStackCount
  );
}

/**
 * Rotates a canonical-order wall (East stack 0 top … South stack `stacksPerSide - 1` bottom) so
 * drawing starts at the first live stack after the break; the broken stack's tiles wrap to the end.
 */
export function rotateWallToLiveStart(
  canonicalWall: readonly TileId[],
  wallBreak: WallBreak,
  stacksPerSide: number,
): TileId[] {
  const liveStartTileIndex =
    getFirstLiveStackPerimeterIndex(wallBreak, stacksPerSide) * WALL_TILES_PER_STACK;
  return [
    ...canonicalWall.slice(liveStartTileIndex),
    ...canonicalWall.slice(0, liveStartTileIndex),
  ];
}

/** Rotates {@link WallTile} objects so draw order starts at the first live stack; metadata is preserved. */
export function rotateWallTilesToLiveStart(
  canonicalOrderedTiles: readonly WallTile[],
  wallBreak: WallBreak,
  stacksPerSide: number,
): WallTile[] {
  const liveStartTileIndex =
    getFirstLiveStackPerimeterIndex(wallBreak, stacksPerSide) * WALL_TILES_PER_STACK;
  return [
    ...canonicalOrderedTiles.slice(liveStartTileIndex),
    ...canonicalOrderedTiles.slice(0, liveStartTileIndex),
  ];
}
