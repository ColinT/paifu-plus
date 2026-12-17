import { Quat, Vec3 } from 'playcanvas';
import type { OriginalSeat } from '@paifu/game-protocol';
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
import { getWallTileLocalEulerAngles, WALL_TILE_STACK_LAYER_STEP } from './wall-placement.js';

const OPEN_MELD_GAP_BEYOND_HAND_ROW = DISCARD_TILE_PITCH_ALONG_ROW * 0.4;

const OPEN_MELD_GAP_BETWEEN_SETS = DISCARD_TILE_PITCH_ALONG_ROW * 0.35;

export const OPEN_MELD_CALLED_TILE_EXTRA_YAW_DEGREES = 90;

/** Tight gap between tiles in one open meld (discard ponds use a wider column pitch). */
const OPEN_MELD_TILE_GAP = 0.001;

function getOpenMeldGapAlongPlayerRight(): number {
  return OPEN_MELD_TILE_GAP;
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

/** Footprint extent along the toward-seat axis — the complement of {@link getOpenMeldTileFootprintAlongPlayerRight}. */
function getOpenMeldTileFootprintAlongTowardSeat(
  orientation: TableOpenMeldTileOrientation,
): number {
  if (orientation === TableOpenMeldTileOrientation.CalledInPlane) {
    return DISCARD_TILE_WORLD_WIDTH;
  }
  return DISCARD_TILE_WORLD_DEPTH;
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
    normalHandSize - 1,
    normalHandSize,
    true,
    normalHandSize,
  );
  return rightHandTileCenterAlongPlayerRight + DISCARD_TILE_WORLD_WIDTH * 0.5;
}

/**
 * Fixed table-relative anchor for the first-called meld's outer (away-from-hand) edge: the hand
 * row's player-right edge, plus a base gap, plus {@link TableOpenMeldTuningKey.AlongPlayerRight}.
 * Deliberately independent of how many melds this seat has actually called, so the corner never
 * moves as new melds come in — see {@link getOpenMeldSetStartAlongPlayerRight}.
 */
function getOpenMeldCornerAlongPlayerRight(
  normalHandSize: number,
  meldTuningAlongPlayerRight: number,
): number {
  const handRowPlayerRightEdgeAlongPlayerRight =
    getOpenMeldHandRowPlayerRightEdgeAlongPlayerRight(normalHandSize);
  return (
    handRowPlayerRightEdgeAlongPlayerRight +
    OPEN_MELD_GAP_BEYOND_HAND_ROW +
    meldTuningAlongPlayerRight
  );
}

function getOpenMeldRowTowardSeatBackEdge(
  originalSeat: OriginalSeat,
  meldAlongTowardSeatTuning: number,
): number {
  const handTuning = getTableSeatHandTuningValues();
  const seatTuning = getTableSeatHandSeatTuningPlacement(originalSeat);
  const handRowAlongTowardSeat =
    handTuning.rowOffsetAlongTowardSeat + seatTuning[TableSeatHandSeatTuningKey.AlongTowardSeat];
  return handRowAlongTowardSeat + meldAlongTowardSeatTuning;
}

/**
 * Kakan's added (4th) tile consumes no row slot of its own along the player-right axis — it sits
 * flat beside the called tile instead, shifted toward the table center (see
 * {@link getOpenMeldTileCenterWorldXZ}).
 */
type OpenMeldRowTile = {
  readonly orientation: TableOpenMeldTileOrientation;
  readonly isAddedBesideCalledTile: boolean;
};

export function getOpenMeldSetSpanAlongPlayerRight(meldTiles: readonly OpenMeldRowTile[]): number {
  const rowTiles = meldTiles.filter((meldTile) => !meldTile.isAddedBesideCalledTile);
  if (rowTiles.length === 0) {
    return 0;
  }
  const gap = getOpenMeldGapAlongPlayerRight();
  let leadingEdge = 0;
  for (let tileIndex = 0; tileIndex < rowTiles.length; tileIndex += 1) {
    const extent = getOpenMeldTileFootprintAlongPlayerRight(rowTiles[tileIndex]!.orientation);
    const center = leadingEdge + extent * 0.5;
    leadingEdge = center + extent * 0.5;
    if (tileIndex < rowTiles.length - 1) {
      leadingEdge += gap;
    }
  }
  return leadingEdge;
}

/**
 * The added-beside tile has no row slot of its own — it returns the offset of the called tile it
 * sits beside instead (the first non-added-beside tile with `CalledInPlane` orientation).
 */
export function getOpenMeldTileCenterOffsetAlongPlayerRightInSet(
  meldTiles: readonly OpenMeldRowTile[],
  tileIndexInMeld: number,
): number {
  const targetTile = meldTiles[tileIndexInMeld];
  if (targetTile === undefined) {
    throw new Error('open meld tile index is out of range');
  }
  const rowTiles = meldTiles.filter((meldTile) => !meldTile.isAddedBesideCalledTile);
  const rowTileIndex = targetTile.isAddedBesideCalledTile
    ? rowTiles.findIndex(
        (meldTile) => meldTile.orientation === TableOpenMeldTileOrientation.CalledInPlane,
      )
    : rowTiles.indexOf(targetTile);
  if (rowTileIndex < 0) {
    throw new Error('open meld has an added-beside tile with no called tile to sit beside');
  }
  const gap = getOpenMeldGapAlongPlayerRight();
  let leadingEdge = 0;
  let center = 0;
  for (let tileIndex = 0; tileIndex <= rowTileIndex; tileIndex += 1) {
    const extent = getOpenMeldTileFootprintAlongPlayerRight(rowTiles[tileIndex]!.orientation);
    center = leadingEdge + extent * 0.5;
    leadingEdge = center + extent * 0.5;
    if (tileIndex < rowTileIndex) {
      leadingEdge += gap;
    }
  }
  return center;
}

/**
 * Melds lay out outside-in in call order: the first-called meld's outer edge sits fixed at the
 * table corner (see {@link getOpenMeldCornerAlongPlayerRight}) and stays there for the rest of
 * the hand, and each later meld fills the space between it and the hand row, one span closer in
 * — so scanning from the corner toward the hand reads oldest to newest. Because the corner is a
 * fixed reservation (not derived from this seat's actual meld count), the first-called meld
 * never moves as new melds are called. `earlierCalledMeldsInSeat` is every meld in this seat
 * called before the one being placed — the melds already occupying the space between the corner
 * and this one.
 */
function getOpenMeldSetStartAlongPlayerRight(
  cornerAlongPlayerRight: number,
  meld: TableOpenMeld,
  earlierCalledMeldsInSeat: readonly TableOpenMeld[],
): number {
  let meldFarEdge = cornerAlongPlayerRight;
  for (const earlierMeld of earlierCalledMeldsInSeat) {
    meldFarEdge -=
      getOpenMeldSetSpanAlongPlayerRight(earlierMeld.tiles) + OPEN_MELD_GAP_BETWEEN_SETS;
  }
  return meldFarEdge - getOpenMeldSetSpanAlongPlayerRight(meld.tiles);
}

export function getOpenMeldTileCenterWorldXZ(
  seatPositionX: number,
  seatPositionZ: number,
  originalSeat: OriginalSeat,
  meld: TableOpenMeld,
  tileIndexInMeld: number,
  earlierCalledMeldsInSeat: readonly TableOpenMeld[],
  normalHandSize: number,
): { readonly x: number; readonly z: number } {
  const meldTuning = getTableOpenMeldTuningValues();
  const cornerAlongPlayerRight = getOpenMeldCornerAlongPlayerRight(
    normalHandSize,
    meldTuning[TableOpenMeldTuningKey.AlongPlayerRight],
  );
  const meldSetStartAlongPlayerRight = getOpenMeldSetStartAlongPlayerRight(
    cornerAlongPlayerRight,
    meld,
    earlierCalledMeldsInSeat,
  );
  const tileAlongPlayerRight =
    meldSetStartAlongPlayerRight +
    getOpenMeldTileCenterOffsetAlongPlayerRightInSet(meld.tiles, tileIndexInMeld);

  const basis = getTableSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const seatTuning = getTableSeatHandSeatTuningPlacement(originalSeat);
  const alongPlayerRight =
    tileAlongPlayerRight + seatTuning[TableSeatHandSeatTuningKey.AlongPlayerRight];
  const rowTowardSeatBackEdge = getOpenMeldRowTowardSeatBackEdge(
    originalSeat,
    meldTuning[TableOpenMeldTuningKey.AlongTowardSeat],
  );
  const meldTile = meld.tiles[tileIndexInMeld];
  if (meldTile === undefined) {
    throw new Error('open meld tile index is out of range');
  }
  const calledTileAlongTowardSeat = getOpenMeldTileCenterAlongTowardSeat(
    rowTowardSeatBackEdge,
    meldTile.orientation,
  );
  // The added-beside tile shares the called tile's row position but sits flat on its
  // table-center side, offset by its own toward-seat footprint so the two tiles touch edge to
  // edge without overlapping (see the module doc on `OpenMeldRowTile`).
  const alongTowardSeat = meldTile.isAddedBesideCalledTile
    ? calledTileAlongTowardSeat -
      (getOpenMeldTileFootprintAlongTowardSeat(meldTile.orientation) + OPEN_MELD_TILE_GAP)
    : calledTileAlongTowardSeat;
  const planarOffset = getPlanarWorldOffsetFromSeatBasis(basis, alongPlayerRight, alongTowardSeat);
  return {
    x: seatPositionX + planarOffset.x,
    z: seatPositionZ + planarOffset.z,
  };
}

export function getOpenMeldTileLocalPosition(
  seatPosition: Vec3,
  originalSeat: OriginalSeat,
  meld: TableOpenMeld,
  tileIndexInMeld: number,
  earlierCalledMeldsInSeat: readonly TableOpenMeld[],
  normalHandSize: number,
): Vec3 {
  const center = getOpenMeldTileCenterWorldXZ(
    seatPosition.x,
    seatPosition.z,
    originalSeat,
    meld,
    tileIndexInMeld,
    earlierCalledMeldsInSeat,
    normalHandSize,
  );
  return new Vec3(
    center.x - seatPosition.x,
    getDiscardPondTileFeltLocalY(seatPosition.y),
    center.z - seatPosition.z,
  );
}

/** Local position for a pitch-flipped open meld tile (caramel side on felt), matching wall face-down Y. */
export function getOpenMeldCaramelUpTileLocalPosition(
  seatPosition: Vec3,
  originalSeat: OriginalSeat,
  meld: TableOpenMeld,
  tileIndexInMeld: number,
  earlierCalledMeldsInSeat: readonly TableOpenMeld[],
  normalHandSize: number,
): Vec3 {
  const faceUpOnFelt = getOpenMeldTileLocalPosition(
    seatPosition,
    originalSeat,
    meld,
    tileIndexInMeld,
    earlierCalledMeldsInSeat,
    normalHandSize,
  );
  return new Vec3(faceUpOnFelt.x, faceUpOnFelt.y + WALL_TILE_STACK_LAYER_STEP, faceUpOnFelt.z);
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

/** Hidden (caramel-up) tile: wall-style pitch flip, plus the same in-plane yaw as a called tile. */
export function getOpenMeldHiddenTileLocalEulerAnglesForSeat(
  seatPosition: Vec3,
  orientation: TableOpenMeldTileOrientation,
): Vec3 {
  const wallEuler = getWallTileLocalEulerAngles(seatPosition);
  if (orientation === TableOpenMeldTileOrientation.FaceUp) {
    return wallEuler;
  }
  return new Vec3(wallEuler.x, wallEuler.y + OPEN_MELD_CALLED_TILE_EXTRA_YAW_DEGREES, wallEuler.z);
}

export function getOpenMeldTileQuaternionForSeat(
  seatPosition: Vec3,
  orientation: TableOpenMeldTileOrientation,
): Quat {
  const euler = getOpenMeldTileLocalEulerAnglesForSeat(seatPosition, orientation);
  return new Quat().setFromEulerAngles(euler.x, euler.y, euler.z);
}
