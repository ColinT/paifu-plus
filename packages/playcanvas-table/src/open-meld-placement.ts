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

/**
 * No ruleset in this project lets a seat call more than 4 open melds (every meld replaces one of
 * the 4 concealed sets a complete hand needs). Reserving space for this many up front — see
 * {@link getOpenMeldCornerAlongPlayerRight} — is what keeps the first-called meld's corner anchor
 * fixed regardless of how many melds actually end up getting called.
 */
const MAXIMUM_OPEN_MELD_COUNT_PER_SEAT = 4;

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

/**
 * Fixed table-relative anchor for the first-called meld's outer (away-from-hand) edge — a
 * reserved distance from the hand row that fits {@link MAXIMUM_OPEN_MELD_COUNT_PER_SEAT} melds of
 * the largest possible footprint (every real pon/chi is 3 tiles: two face-up, one rotated called
 * tile). Reserving the worst case up front, rather than measuring this seat's actual melds, means
 * the corner position never depends on how many melds this seat has actually called — see
 * {@link getOpenMeldSetStartAlongPlayerRight}.
 */
function getOpenMeldCornerAlongPlayerRight(normalHandSize: number): number {
  const handRowPlayerRightEdgeAlongPlayerRight =
    getOpenMeldHandRowPlayerRightEdgeAlongPlayerRight(normalHandSize);
  const maximumMeldSpan = getOpenMeldSetSpanAlongPlayerRight([
    { orientation: TableOpenMeldTileOrientation.FaceUp },
    { orientation: TableOpenMeldTileOrientation.CalledInPlane },
    { orientation: TableOpenMeldTileOrientation.FaceUp },
  ]);
  const reservedSpanForMaximumMelds =
    MAXIMUM_OPEN_MELD_COUNT_PER_SEAT * maximumMeldSpan +
    (MAXIMUM_OPEN_MELD_COUNT_PER_SEAT - 1) * OPEN_MELD_GAP_BETWEEN_SETS;
  return (
    handRowPlayerRightEdgeAlongPlayerRight +
    OPEN_MELD_GAP_BEYOND_HAND_ROW +
    reservedSpanForMaximumMelds
  );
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
  meldTuningAlongPlayerRight: number,
  meld: TableOpenMeld,
  earlierCalledMeldsInSeat: readonly TableOpenMeld[],
): number {
  let meldFarEdge = cornerAlongPlayerRight + meldTuningAlongPlayerRight;
  for (const earlierMeld of earlierCalledMeldsInSeat) {
    meldFarEdge -=
      getOpenMeldSetSpanAlongPlayerRight(earlierMeld.tiles) + OPEN_MELD_GAP_BETWEEN_SETS;
  }
  return meldFarEdge - getOpenMeldSetSpanAlongPlayerRight(meld.tiles);
}

export function getOpenMeldTileCenterWorldXZ(
  seatPositionX: number,
  seatPositionZ: number,
  compassSeatIndex: number,
  meld: TableOpenMeld,
  tileIndexInMeld: number,
  earlierCalledMeldsInSeat: readonly TableOpenMeld[],
  normalHandSize: number,
): { readonly x: number; readonly z: number } {
  const cornerAlongPlayerRight = getOpenMeldCornerAlongPlayerRight(normalHandSize);
  const meldTuning = getTableOpenMeldTuningValues();
  const meldSetStartAlongPlayerRight = getOpenMeldSetStartAlongPlayerRight(
    cornerAlongPlayerRight,
    meldTuning[TableOpenMeldTuningKey.AlongPlayerRight],
    meld,
    earlierCalledMeldsInSeat,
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
  earlierCalledMeldsInSeat: readonly TableOpenMeld[],
  normalHandSize: number,
): Vec3 {
  const center = getOpenMeldTileCenterWorldXZ(
    seatPosition.x,
    seatPosition.z,
    compassSeatIndex,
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
