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

/** Which of a wall stack's two tiles: the bottom tile (rendered lower) or the top tile. */
export enum WallTileLayer {
  Bottom = 'bottom',
  Top = 'top',
}

/** Y-stacking multiplier: bottom tile at height 0, top tile one step above it. */
function getWallTileLayerHeightOrder(layerIndex: WallTileLayer): number {
  switch (layerIndex) {
    case WallTileLayer.Bottom:
      return 0;
    case WallTileLayer.Top:
      return 1;
    default:
      throw new Error(`Unhandled wall tile layer ${layerIndex as string}.`);
  }
}

/** Face-down on the felt so the caramel side band faces up (discard pond + 180° pitch). */
export const WALL_TILE_CARAMEL_UP_PITCH_DEGREES = 180;

export function getWallStackPitchWorld(): number {
  return WALL_TILE_WORLD_WIDTH;
}

/**
 * Perimeter draw sequence at each compass seat index ({@link COMPASS_SEAT_WORLD_POSITIONS}):
 * East (0), North (3), West (2), South (1).
 */
export const WALL_COMPASS_SEAT_INDICES_IN_DRAW_ORDER: readonly number[] = [0, 3, 2, 1];

export function getWallSideSequenceInDrawOrder(sideIndex: number): number {
  const sequenceIndex = WALL_COMPASS_SEAT_INDICES_IN_DRAW_ORDER.indexOf(sideIndex);
  if (sequenceIndex < 0) {
    throw new Error(`Wall side index ${sideIndex} is not in perimeter draw order.`);
  }
  return sequenceIndex;
}

/**
 * Stack 0 sits at the seated player's right along the wall (live end for East). Higher indices
 * proceed clockwise along the combined wall toward the next compass side.
 */
export function getWallStackIndexAlongPlayerRight(stackIndex: number): number {
  if (stackIndex < 0 || stackIndex >= WALL_STACKS_PER_SIDE) {
    throw new Error(`Wall stack index ${stackIndex} is out of range.`);
  }
  return WALL_STACKS_PER_SIDE - 1 - stackIndex;
}

/**
 * Draw order 0 is East stack 0 top (live end at dealer's right). Then that stack's bottom, then
 * along East, then North, West, and South (back toward East).
 */
/** Order a stack's two tiles are drawn in: top first, then bottom. */
function getWallTileLayerDrawOrder(layerIndex: WallTileLayer): number {
  switch (layerIndex) {
    case WallTileLayer.Top:
      return 0;
    case WallTileLayer.Bottom:
      return 1;
    default:
      throw new Error(`Unhandled wall tile layer ${layerIndex as string}.`);
  }
}

export function getWallDrawOrderIndex(
  sideIndex: number,
  stackIndex: number,
  layerIndex: WallTileLayer,
): number {
  if (stackIndex < 0 || stackIndex >= WALL_STACKS_PER_SIDE) {
    throw new Error(`Wall stack index ${stackIndex} is out of range.`);
  }
  const stackOrder = getWallSideSequenceInDrawOrder(sideIndex) * WALL_STACKS_PER_SIDE + stackIndex;
  const layerOrder = getWallTileLayerDrawOrder(layerIndex);
  return stackOrder * WALL_TILES_PER_STACK + layerOrder;
}

/**
 * Canonical draw-order index of the first live slot after the dice-determined wall break: the
 * stack right after {@link breakStackIndexFromPlayerRight} on {@link breakSideIndex}'s wall.
 */
export function getWallBreakRotationOffset(
  breakSideIndex: number,
  breakStackIndexFromPlayerRight: number,
): number {
  if (
    breakStackIndexFromPlayerRight < 0 ||
    breakStackIndexFromPlayerRight >= WALL_STACKS_PER_SIDE
  ) {
    throw new Error(`Wall break stack index ${breakStackIndexFromPlayerRight} is out of range.`);
  }
  const brokenStackOrder =
    getWallSideSequenceInDrawOrder(breakSideIndex) * WALL_STACKS_PER_SIDE +
    breakStackIndexFromPlayerRight;
  return ((brokenStackOrder + 1) * WALL_TILES_PER_STACK) % WALL_SLOT_COUNT;
}

/** Rotates a canonical {@link getWallDrawOrderIndex} so the break's first live slot becomes 0. */
export function getWallSlotDrawOrderIndexFromBreak(
  canonicalDrawOrderIndex: number,
  wallBreakRotationOffset: number,
): number {
  return (canonicalDrawOrderIndex - wallBreakRotationOffset + WALL_SLOT_COUNT) % WALL_SLOT_COUNT;
}

/** @param tilesDrawnFromLiveWall Tiles drawn from the live wall since this hand's deal (not deal-to-hand). */
export function isWallSlotRemaining(
  drawOrderIndex: number,
  tilesDrawnFromLiveWall: number,
): boolean {
  const clampedDrawn = Math.max(0, Math.min(tilesDrawnFromLiveWall, WALL_SLOT_COUNT));
  return drawOrderIndex >= clampedDrawn;
}

export function getWallStackCenterWorldXZ(
  stackIndex: number,
  seatPositionX: number,
  seatPositionZ: number,
): { readonly x: number; readonly z: number } {
  const basis = getTableSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const stackFromCenter =
    getWallStackIndexAlongPlayerRight(stackIndex) - (WALL_STACKS_PER_SIDE - 1) / 2;
  return getPlanarWorldOffsetFromSeatBasis(
    basis,
    stackFromCenter * getWallStackPitchWorld(),
    WALL_CENTERLINE_FROM_ORIGIN,
  );
}

/** World Y of entity origin after {@link WALL_TILE_CARAMEL_UP_PITCH_DEGREES} (lowest mesh point on felt). */
export function getWallTileWorldY(layerIndex: WallTileLayer): number {
  return (
    TABLE_FELT_TOP_Y +
    DISCARD_TILE_FELT_SURFACE_CLEARANCE +
    WALL_TILE_STACK_LAYER_STEP +
    getWallTileLayerHeightOrder(layerIndex) * WALL_TILE_STACK_LAYER_STEP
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
  layerIndex: WallTileLayer,
): Vec3 {
  const center = getWallStackCenterWorldXZ(stackIndex, seatPosition.x, seatPosition.z);
  const feltLocalY =
    getDiscardPondTileFeltLocalY(seatPosition.y) +
    WALL_TILE_STACK_LAYER_STEP +
    getWallTileLayerHeightOrder(layerIndex) * WALL_TILE_STACK_LAYER_STEP;
  return new Vec3(center.x - seatPosition.x, feltLocalY, center.z - seatPosition.z);
}
