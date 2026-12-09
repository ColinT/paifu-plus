import {
  getPlanarWorldOffsetFromSeatBasis,
  getTableSeatViewBasisXZ,
} from './table-seat-planar-geometry.js';
import {
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_THICKNESS,
  DISCARD_TILE_WORLD_WIDTH,
} from './table-world-layout.js';
import { DISCARD_TILE_FELT_SURFACE_CLEARANCE, TABLE_FELT_TOP_Y } from './tile-dimensions.js';

/** Four walls, one in front of each compass seat. */
export const WALL_SIDE_COUNT = 4;

/** Yonma live wall: 17 stacks per side. */
export const WALL_STACKS_PER_SIDE = 17;

export const WALL_TILES_PER_STACK = 2;

export const WALL_SLOT_COUNT = WALL_SIDE_COUNT * WALL_STACKS_PER_SIDE * WALL_TILES_PER_STACK;

/** Layout extents after {@link WALL_TILE_BODY_STAND_PITCH_DEGREES} on discard pond mesh. */
export const WALL_TILE_WORLD_WIDTH = DISCARD_TILE_WORLD_WIDTH;

export const WALL_TILE_WORLD_HEIGHT = DISCARD_TILE_WORLD_DEPTH;

export const WALL_TILE_WORLD_DEPTH = DISCARD_TILE_WORLD_THICKNESS;

/** Pitch face-up discard mesh on the tile body; parent keeps {@link getDiscardPondTileEulerAnglesForSeat}. */
export const WALL_TILE_BODY_STAND_PITCH_DEGREES = -90;

/** Inner face of each wall, outside discard ponds (~1.5) and inside seat markers (3.15). */
export const WALL_INNER_FACE_FROM_ORIGIN = 2;

export const WALL_CENTERLINE_FROM_ORIGIN =
  WALL_INNER_FACE_FROM_ORIGIN + WALL_TILE_WORLD_DEPTH * 0.5;

const WALL_STACK_GAP = 0.004;

const WALL_LAYER_GAP = 0.0005;

export const WALL_TILE_LAYER_BOTTOM = 0;

export const WALL_TILE_LAYER_TOP = 1;

export function getWallStackPitchWorld(): number {
  return WALL_TILE_WORLD_WIDTH + WALL_STACK_GAP;
}

/**
 * Draw order 0 is East stack 0 top (live end). Then that stack's bottom, then along playerRight,
 * then South, West, North.
 */
export function getWallDrawOrderIndex(
  sideIndex: number,
  stackIndex: number,
  layerIndex: number,
): number {
  const stackOrder = sideIndex * WALL_STACKS_PER_SIDE + stackIndex;
  const layerOrder = layerIndex === WALL_TILE_LAYER_TOP ? 0 : 1;
  return stackOrder * WALL_TILES_PER_STACK + layerOrder;
}

export function isWallSlotRemaining(drawOrderIndex: number, wallRemaining: number): boolean {
  const clampedRemaining = Math.max(0, Math.min(wallRemaining, WALL_SLOT_COUNT));
  const tilesDrawn = WALL_SLOT_COUNT - clampedRemaining;
  return drawOrderIndex >= tilesDrawn;
}

export function getWallStackCenterWorldXZ(
  stackIndex: number,
  seatPositionX: number,
  seatPositionZ: number,
): { readonly x: number; readonly z: number } {
  const basis = getTableSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const stackFromCenter = stackIndex - (WALL_STACKS_PER_SIDE - 1) / 2;
  return getPlanarWorldOffsetFromSeatBasis(
    basis,
    stackFromCenter * getWallStackPitchWorld(),
    WALL_CENTERLINE_FROM_ORIGIN,
  );
}

/** Parent origin: pitched discard mesh lowest world Y sits on the felt (see body stand pitch). */
export function getWallTileWorldY(layerIndex: number): number {
  const standPivotYOffset = WALL_TILE_WORLD_HEIGHT * 0.5;
  return (
    TABLE_FELT_TOP_Y +
    DISCARD_TILE_FELT_SURFACE_CLEARANCE +
    standPivotYOffset +
    layerIndex * (WALL_TILE_WORLD_HEIGHT + WALL_LAYER_GAP)
  );
}
