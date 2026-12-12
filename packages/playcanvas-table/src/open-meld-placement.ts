import { Quat, Vec3 } from 'playcanvas';
import {
  getPlanarWorldOffsetFromSeatBasis,
  getTableSeatViewBasisXZ,
} from './table-seat-planar-geometry.js';
import {
  DISCARD_TILE_PITCH_ALONG_ROW,
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_WIDTH,
  getDiscardPondTileEulerAnglesForSeat,
  getDiscardPondTileFeltLocalY,
} from './discard-pond-placement.js';
import type { TableOpenMeld, TableOpenMeldTile } from './table-view-model.js';
import { getSeatHandSlotOffsetAlongPlayerRight } from './seat-hand-placement.js';
import {
  getTableSeatHandSeatTuningPlacement,
  getTableSeatHandTuningValues,
  TableSeatHandSeatTuningKey,
} from './table-seat-hand-tuning.js';
import { getTableOpenMeldTuningValues, TableOpenMeldTuningKey } from './table-open-meld-tuning.js';
import { TableOpenMeldTileOrientation } from './table-view-model.js';

const OPEN_MELD_GAP_BEYOND_HAND_ROW = DISCARD_TILE_PITCH_ALONG_ROW * 0.4;

const OPEN_MELD_GAP_BETWEEN_SETS = DISCARD_TILE_PITCH_ALONG_ROW * 0.35;

export const OPEN_MELD_CALLED_TILE_EXTRA_YAW_DEGREES = 90;

/** Tight gap between tiles in one open meld (discard ponds use a wider column pitch). */
const OPEN_MELD_TILE_GAP_ALONG_PLAYER_RIGHT = 0.001;

function getOpenMeldGapAlongPlayerRight(): number {
  return OPEN_MELD_TILE_GAP_ALONG_PLAYER_RIGHT;
}

/** Footprint extent along the hand row when the tile is laid on the felt. */
export function getOpenMeldTileFootprintAlongPlayerRight(
  orientation: TableOpenMeldTileOrientation,
): number {
  if (orientation === TableOpenMeldTileOrientation.CalledInPlane) {
    return DISCARD_TILE_WORLD_DEPTH;
  }
  return DISCARD_TILE_WORLD_WIDTH;
}

/** Tile center offset along toward-seat so meld tiles share one player-facing edge line. */
export function getOpenMeldTileCenterAlongTowardSeat(
  rowTowardSeatBackEdge: number,
  orientation: TableOpenMeldTileOrientation,
): number {
  if (orientation === TableOpenMeldTileOrientation.CalledInPlane) {
    return rowTowardSeatBackEdge - DISCARD_TILE_WORLD_WIDTH * 0.5;
  }
  return rowTowardSeatBackEdge - DISCARD_TILE_WORLD_DEPTH * 0.5;
}

/**
 * Melds anchor to where a full concealed hand's player-right-most tile would sit: a fixed,
 * table-relative position derived only from the ruleset's normal hand size. This deliberately
 * ignores the seat's live concealed tile count, so open melds stay put as tiles get melded away
 * instead of sliding inward to track the shrinking concealed row.
 */
function getOpenMeldHandRowPlayerRightEdgeAlongPlayerRight(normalHandSize: number): number {
  const rightHandTileCenterAlongPlayerRight = getSeatHandSlotOffsetAlongPlayerRight(
    0,
    normalHandSize,
    true,
    normalHandSize,
  );
  return rightHandTileCenterAlongPlayerRight + DISCARD_TILE_WORLD_WIDTH * 0.5;
}

function getOpenMeldRowTowardSeatBackEdge(
  compassSeatIndex: number,
  meldAlongTowardSeatTuning: number,
): number {
  const handTuning = getTableSeatHandTuningValues();
  const seatTuning = getTableSeatHandSeatTuningPlacement(compassSeatIndex);
  const handRowAlongTowardSeat =
    handTuning.rowOffsetAlongTowardSeat + seatTuning[TableSeatHandSeatTuningKey.AlongTowardSeat];
  return handRowAlongTowardSeat + meldAlongTowardSeatTuning;
}

export function getOpenMeldSetSpanAlongPlayerRight(
  meldTiles: readonly Pick<TableOpenMeldTile, 'orientation'>[],
): number {
  if (meldTiles.length === 0) {
    return 0;
  }
  const gap = getOpenMeldGapAlongPlayerRight();
  let leadingEdge = 0;
  for (let tileIndex = 0; tileIndex < meldTiles.length; tileIndex += 1) {
    const extent = getOpenMeldTileFootprintAlongPlayerRight(meldTiles[tileIndex]!.orientation);
    const center = leadingEdge + extent * 0.5;
    leadingEdge = center + extent * 0.5;
    if (tileIndex < meldTiles.length - 1) {
      leadingEdge += gap;
    }
  }
  return leadingEdge;
}

export function getOpenMeldTileCenterOffsetAlongPlayerRightInSet(
  meldTiles: readonly Pick<TableOpenMeldTile, 'orientation'>[],
  tileIndexInMeld: number,
): number {
  const gap = getOpenMeldGapAlongPlayerRight();
  let leadingEdge = 0;
  for (let tileIndex = 0; tileIndex < meldTiles.length; tileIndex += 1) {
    const extent = getOpenMeldTileFootprintAlongPlayerRight(meldTiles[tileIndex]!.orientation);
    const center = leadingEdge + extent * 0.5;
    if (tileIndex === tileIndexInMeld) {
      return center;
    }
    leadingEdge = center + extent * 0.5;
    if (tileIndex < meldTiles.length - 1) {
      leadingEdge += gap;
    }
  }
  throw new Error('open meld tile index is out of range');
}

/**
 * Melds lay out inside-out in call order: the first-called meld sits right next to the hand row
 * and stays there for the rest of the hand, and each later meld is pushed one span further out,
 * so scanning from the hand toward the outer edge reads oldest to newest. This keeps every
 * already-placed meld fixed as new melds are called, instead of shifting outward (and off the
 * table) every time. `meldsNearerHandInSeat` is every meld in this seat called before the one
 * being placed — the melds already occupying the space between the hand row and this one.
 */
function getOpenMeldSetStartAlongPlayerRight(
  handRowPlayerRightEdgeAlongPlayerRight: number,
  meldTuningAlongPlayerRight: number,
  meldsNearerHandInSeat: readonly TableOpenMeld[],
): number {
  let meldSetStart =
    handRowPlayerRightEdgeAlongPlayerRight +
    OPEN_MELD_GAP_BEYOND_HAND_ROW +
    meldTuningAlongPlayerRight;
  for (const nearerMeld of meldsNearerHandInSeat) {
    meldSetStart +=
      getOpenMeldSetSpanAlongPlayerRight(nearerMeld.tiles) + OPEN_MELD_GAP_BETWEEN_SETS;
  }
  return meldSetStart;
}

export function getOpenMeldTileCenterWorldXZ(
  seatPositionX: number,
  seatPositionZ: number,
  compassSeatIndex: number,
  meld: TableOpenMeld,
  tileIndexInMeld: number,
  meldsNearerHandInSeat: readonly TableOpenMeld[],
  normalHandSize: number,
): { readonly x: number; readonly z: number } {
  const handRowPlayerRightEdgeAlongPlayerRight =
    getOpenMeldHandRowPlayerRightEdgeAlongPlayerRight(normalHandSize);
  const meldTuning = getTableOpenMeldTuningValues();
  const meldSetStartAlongPlayerRight = getOpenMeldSetStartAlongPlayerRight(
    handRowPlayerRightEdgeAlongPlayerRight,
    meldTuning[TableOpenMeldTuningKey.AlongPlayerRight],
    meldsNearerHandInSeat,
  );
  const tileAlongPlayerRight =
    meldSetStartAlongPlayerRight +
    getOpenMeldTileCenterOffsetAlongPlayerRightInSet(meld.tiles, tileIndexInMeld);

  const basis = getTableSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const seatTuning = getTableSeatHandSeatTuningPlacement(compassSeatIndex);
  const alongPlayerRight =
    tileAlongPlayerRight + seatTuning[TableSeatHandSeatTuningKey.AlongPlayerRight];
  const rowTowardSeatBackEdge = getOpenMeldRowTowardSeatBackEdge(
    compassSeatIndex,
    meldTuning[TableOpenMeldTuningKey.AlongTowardSeat],
  );
  const meldTile = meld.tiles[tileIndexInMeld];
  if (meldTile === undefined) {
    throw new Error('open meld tile index is out of range');
  }
  const alongTowardSeat = getOpenMeldTileCenterAlongTowardSeat(
    rowTowardSeatBackEdge,
    meldTile.orientation,
  );
  const planarOffset = getPlanarWorldOffsetFromSeatBasis(basis, alongPlayerRight, alongTowardSeat);
  return {
    x: seatPositionX + planarOffset.x,
    z: seatPositionZ + planarOffset.z,
  };
}

export function getOpenMeldTileLocalPosition(
  seatPosition: Vec3,
  compassSeatIndex: number,
  meld: TableOpenMeld,
  tileIndexInMeld: number,
  meldsNearerHandInSeat: readonly TableOpenMeld[],
  normalHandSize: number,
): Vec3 {
  const center = getOpenMeldTileCenterWorldXZ(
    seatPosition.x,
    seatPosition.z,
    compassSeatIndex,
    meld,
    tileIndexInMeld,
    meldsNearerHandInSeat,
    normalHandSize,
  );
  return new Vec3(
    center.x - seatPosition.x,
    getDiscardPondTileFeltLocalY(seatPosition.y),
    center.z - seatPosition.z,
  );
}

export function getOpenMeldTileLocalEulerAnglesForSeat(
  seatPosition: Vec3,
  orientation: TableOpenMeldTileOrientation,
): Vec3 {
  const discardEuler = getDiscardPondTileEulerAnglesForSeat(seatPosition);
  if (orientation === TableOpenMeldTileOrientation.FaceUp) {
    return discardEuler;
  }
  return new Vec3(
    discardEuler.x,
    discardEuler.y + OPEN_MELD_CALLED_TILE_EXTRA_YAW_DEGREES,
    discardEuler.z,
  );
}

export function getOpenMeldTileQuaternionForSeat(
  seatPosition: Vec3,
  orientation: TableOpenMeldTileOrientation,
): Quat {
  const euler = getOpenMeldTileLocalEulerAnglesForSeat(seatPosition, orientation);
  return new Quat().setFromEulerAngles(euler.x, euler.y, euler.z);
}
