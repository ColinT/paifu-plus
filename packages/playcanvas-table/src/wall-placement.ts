import { Vec3 } from 'playcanvas';
import {
  getDiscardPondTileEulerAnglesForSeat,
  getDiscardPondTileFeltLocalY,
} from './discard-pond-placement.js';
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

/** Same face-up discard pond mesh: width × thickness (Y) × face depth (local Z). */
export const WALL_TILE_WORLD_WIDTH = DISCARD_TILE_WORLD_WIDTH;

export const WALL_TILE_STACK_LAYER_STEP = DISCARD_TILE_WORLD_THICKNESS;

/** Footprint depth toward table center (discard {@link DISCARD_TILE_WORLD_DEPTH}). */
export const WALL_TILE_WORLD_DEPTH = DISCARD_TILE_WORLD_DEPTH;

/** Inner face of each wall, outside discard ponds (~1.5) and inside seat markers (3.15). */
export const WALL_INNER_FACE_FROM_ORIGIN = 2;

export const WALL_CENTERLINE_FROM_ORIGIN =
  WALL_INNER_FACE_FROM_ORIGIN + WALL_TILE_WORLD_DEPTH * 0.5;

export const WALL_TILE_LAYER_BOTTOM = 0;

export const WALL_TILE_LAYER_TOP = 1;

/** Face-down on the felt so the caramel side band faces up (discard pond + 180° pitch). */
export const WALL_TILE_CARAMEL_UP_PITCH_DEGREES = 180;

export function getWallStackPitchWorld(): number {
  return WALL_TILE_WORLD_WIDTH;
}

/**
 * Perimeter stack index along one wall for clockwise draws from the live end (East dealer's
 * right / +X on the East wall). East and West count down stack index; South and North count up.
 */
export function getWallClockwiseStackTraversalIndex(sideIndex: number, stackIndex: number): number {
  if (stackIndex < 0 || stackIndex >= WALL_STACKS_PER_SIDE) {
    throw new Error(`Wall stack index ${stackIndex} is out of range.`);
  }
  const countsDownAlongWall = sideIndex === 0 || sideIndex === 2;
  if (countsDownAlongWall) {
    return WALL_STACKS_PER_SIDE - 1 - stackIndex;
  }
  return stackIndex;
}

/**
 * Draw order 0 is East stack 16 top (live end at dealer's right). Then that stack's bottom, then
 * along the East wall toward stack 0, then South 0→16, West 16→0, North 0→16 (clockwise).
 */
export function getWallDrawOrderIndex(
  sideIndex: number,
  stackIndex: number,
  layerIndex: number,
): number {
  const stackOrder =
    sideIndex * WALL_STACKS_PER_SIDE + getWallClockwiseStackTraversalIndex(sideIndex, stackIndex);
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

/** World Y of entity origin after {@link WALL_TILE_CARAMEL_UP_PITCH_DEGREES} (lowest mesh point on felt). */
export function getWallTileWorldY(layerIndex: number): number {
  return (
    TABLE_FELT_TOP_Y +
    DISCARD_TILE_FELT_SURFACE_CLEARANCE +
    WALL_TILE_STACK_LAYER_STEP +
    layerIndex * WALL_TILE_STACK_LAYER_STEP
  );
}

export function getWallTileLocalEulerAngles(seatPosition: Vec3): Vec3 {
  const discardEuler = getDiscardPondTileEulerAnglesForSeat(seatPosition);
  return new Vec3(
    WALL_TILE_CARAMEL_UP_PITCH_DEGREES + discardEuler.x,
    discardEuler.y,
    discardEuler.z,
  );
}

/** Local position under a compass seat anchor; matches discard pond transform conventions. */
export function getWallTileLocalPosition(
  seatPosition: Vec3,
  stackIndex: number,
  layerIndex: number,
): Vec3 {
  const center = getWallStackCenterWorldXZ(stackIndex, seatPosition.x, seatPosition.z);
  const feltLocalY =
    getDiscardPondTileFeltLocalY(seatPosition.y) +
    WALL_TILE_STACK_LAYER_STEP +
    layerIndex * WALL_TILE_STACK_LAYER_STEP;
  return new Vec3(center.x - seatPosition.x, feltLocalY, center.z - seatPosition.z);
}
