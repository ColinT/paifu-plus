import { OriginalSeat, WallTileStackPosition } from '@paifu/game-protocol';
import { Vec3 } from 'playcanvas';
import { getCompassSeatWorldPosition } from './table-world-layout.js';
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

/** Bottom tile sits lower on the felt; top tile one stack step above it. */
const WALL_TILE_LAYERS_IN_HEIGHT_ORDER: readonly WallTileLayer[] = [
  WallTileLayer.Bottom,
  WallTileLayer.Top,
];

/** Top tile is drawn from a stack first, then the bottom tile. */
const WALL_TILE_LAYERS_IN_STACK_DRAW_ORDER: readonly WallTileLayer[] = [
  WallTileLayer.Top,
  WallTileLayer.Bottom,
];

function getWallTileLayerHeightOrder(layerIndex: WallTileLayer): number {
  const heightOrder = WALL_TILE_LAYERS_IN_HEIGHT_ORDER.indexOf(layerIndex);
  if (heightOrder < 0) {
    throw new Error(`Wall tile layer ${layerIndex} is not in height order.`);
  }
  return heightOrder;
}

function getWallTileLayerDrawOrder(layerIndex: WallTileLayer): number {
  const drawOrder = WALL_TILE_LAYERS_IN_STACK_DRAW_ORDER.indexOf(layerIndex);
  if (drawOrder < 0) {
    throw new Error(`Wall tile layer ${layerIndex} is not in stack draw order.`);
  }
  return drawOrder;
}

/** Face-down on the felt so the caramel side band faces up (discard pond + 180° pitch). */
export const WALL_TILE_CARAMEL_UP_PITCH_DEGREES = 180;

export function getWallStackPitchWorld(): number {
  return WALL_TILE_WORLD_WIDTH;
}

/** Perimeter draw sequence: East → North → West → South (not compass UI order). */
export const WALL_ORIGINAL_SEATS_IN_PERIMETER_DRAW_ORDER: readonly OriginalSeat[] = [
  OriginalSeat.East,
  OriginalSeat.North,
  OriginalSeat.West,
  OriginalSeat.South,
];

export function getWallSideSequenceInDrawOrder(wallOriginalSeat: OriginalSeat): number {
  const sequenceIndex = WALL_ORIGINAL_SEATS_IN_PERIMETER_DRAW_ORDER.indexOf(wallOriginalSeat);
  if (sequenceIndex < 0) {
    throw new Error(`Wall original seat ${wallOriginalSeat} is not in perimeter draw order.`);
  }
  return sequenceIndex;
}

/**
 * Maps an authoring {@link stackIndex} (0 = live end at the seated player's right) to the same
 * 0..{@link WALL_STACKS_PER_SIDE}−1 range along that axis for world placement offset math — not a
 * separate domain tag, just reversed indexing so stack 0 anchors at player-right.
 */
export function getWallStackIndexAlongPlayerRight(stackIndex: number): number {
  if (stackIndex < 0 || stackIndex >= WALL_STACKS_PER_SIDE) {
    throw new Error(`Wall stack index ${stackIndex} is out of range.`);
  }
  return WALL_STACKS_PER_SIDE - 1 - stackIndex;
}

/**
 * Flat 0..{@link WALL_SLOT_COUNT}−1 draw sequence: East stack 0 top (live end), that stack's
 * bottom, then along East → North → West → South. Layer slots within a stack follow
 * {@link WALL_TILE_LAYERS_IN_STACK_DRAW_ORDER}.
 */
/** Flat perimeter stack index for a compass side + stack along that wall (East → North → West → South). */
export function getPerimeterStackIndexForWallSideStack(
  wallOriginalSeat: OriginalSeat,
  stackIndex: number,
): number {
  return getWallSideSequenceInDrawOrder(wallOriginalSeat) * WALL_STACKS_PER_SIDE + stackIndex;
}

export function getWallOriginalSeatAndStackIndexForPerimeterStack(perimeterStackIndex: number): {
  readonly wallOriginalSeat: OriginalSeat;
  readonly stackIndexAlongSide: number;
} {
  const totalPerimeterStacks = WALL_SIDE_COUNT * WALL_STACKS_PER_SIDE;
  if (perimeterStackIndex < 0 || perimeterStackIndex >= totalPerimeterStacks) {
    throw new Error(`Perimeter stack index ${perimeterStackIndex} is out of range.`);
  }
  const sideSequence = Math.floor(perimeterStackIndex / WALL_STACKS_PER_SIDE);
  const stackIndexAlongSide = perimeterStackIndex % WALL_STACKS_PER_SIDE;
  const wallOriginalSeat = WALL_ORIGINAL_SEATS_IN_PERIMETER_DRAW_ORDER[sideSequence];
  if (wallOriginalSeat === undefined) {
    throw new Error(`Perimeter side sequence ${sideSequence} has no wall seat.`);
  }
  return { wallOriginalSeat, stackIndexAlongSide };
}

export function getWallTileLayerForStackPosition(
  positionInStack: WallTileStackPosition,
): WallTileLayer {
  if (positionInStack === WallTileStackPosition.Top) {
    return WallTileLayer.Top;
  }
  if (positionInStack === WallTileStackPosition.Bottom) {
    return WallTileLayer.Bottom;
  }
  throw new Error(`Wall stack position ${positionInStack} is not supported.`);
}

export function getWallTileWorldPositionFromPerimeter(
  perimeterStackIndex: number,
  positionInStack: WallTileStackPosition,
): Vec3 {
  const { wallOriginalSeat, stackIndexAlongSide } =
    getWallOriginalSeatAndStackIndexForPerimeterStack(perimeterStackIndex);
  const layer = getWallTileLayerForStackPosition(positionInStack);
  const seatPosition = getCompassSeatWorldPosition(wallOriginalSeat);
  const local = getWallTileLocalPosition(seatPosition, stackIndexAlongSide, layer);
  return new Vec3(seatPosition.x + local.x, seatPosition.y + local.y, seatPosition.z + local.z);
}

/** Fly-in origin in the drawing player's seat-hand anchor local space. */
export function getWallDrawFlyInFromLocalPositionInSeatAnchor(
  drawingSeatAnchorPosition: Vec3,
  perimeterStackIndex: number,
  positionInStack: WallTileStackPosition,
): Vec3 {
  const world = getWallTileWorldPositionFromPerimeter(perimeterStackIndex, positionInStack);
  return new Vec3(
    world.x - drawingSeatAnchorPosition.x,
    world.y - drawingSeatAnchorPosition.y,
    world.z - drawingSeatAnchorPosition.z,
  );
}

export function getWallRemainingSlotPoolKey(
  perimeterStackIndex: number,
  positionInStack: string,
): string {
  return `${perimeterStackIndex}:${positionInStack}`;
}

export function getWallDrawOrderIndex(
  wallOriginalSeat: OriginalSeat,
  stackIndex: number,
  layerIndex: WallTileLayer,
): number {
  if (stackIndex < 0 || stackIndex >= WALL_STACKS_PER_SIDE) {
    throw new Error(`Wall stack index ${stackIndex} is out of range.`);
  }
  const stackOrder =
    getWallSideSequenceInDrawOrder(wallOriginalSeat) * WALL_STACKS_PER_SIDE + stackIndex;
  const layerOrder = getWallTileLayerDrawOrder(layerIndex);
  return stackOrder * WALL_TILES_PER_STACK + layerOrder;
}

/**
 * Canonical draw-order index of the first live slot after the dice-determined wall break: the
 * stack right after {@link breakStackIndexFromPlayerRight} on {@link breakOriginalSeat}'s wall.
 */
export function getWallBreakRotationOffset(
  breakOriginalSeat: OriginalSeat,
  breakStackIndexFromPlayerRight: number,
): number {
  if (
    breakStackIndexFromPlayerRight < 0 ||
    breakStackIndexFromPlayerRight >= WALL_STACKS_PER_SIDE
  ) {
    throw new Error(`Wall break stack index ${breakStackIndexFromPlayerRight} is out of range.`);
  }
  const brokenStackOrder =
    getWallSideSequenceInDrawOrder(breakOriginalSeat) * WALL_STACKS_PER_SIDE +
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

/** Face-up dora / kan-dora indicator on the wall stack (same yaw as discard pond). */
export function getWallTileFaceUpLocalEulerAngles(seatPosition: Vec3): Vec3 {
  return getDiscardPondTileEulerAnglesForSeat(seatPosition);
}

export function getWallTileFaceUpLocalPosition(
  seatPosition: Vec3,
  stackIndex: number,
  layerIndex: WallTileLayer,
): Vec3 {
  const center = getWallStackCenterWorldXZ(stackIndex, seatPosition.x, seatPosition.z);
  const feltLocalY =
    getDiscardPondTileFeltLocalY(seatPosition.y) +
    getWallTileLayerHeightOrder(layerIndex) * WALL_TILE_STACK_LAYER_STEP;
  return new Vec3(center.x - seatPosition.x, feltLocalY, center.z - seatPosition.z);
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
