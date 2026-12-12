import { Entity, type Vec3 } from 'playcanvas';
import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat } from '@paifu/game-protocol';
import type { SharedDiscardPondTileMeshes } from './create-discard-pond-tile-3d.js';
import { getCompassSeatWorldPosition } from './table-world-layout.js';
import { getCompassOrderIndexForOriginalSeat } from './original-seat-compass-order.js';
import { createWallTile3D } from './create-wall-tile-3d.js';
import { type WallTileMaterials } from './set-wall-tile-materials.js';
import {
  getWallBreakRotationOffset,
  getWallDrawOrderIndex,
  getWallSlotDrawOrderIndexFromBreak,
  getWallTileLocalEulerAngles,
  getWallTileLocalPosition,
  isWallSlotRemaining,
  WALL_SLOT_COUNT,
  WALL_STACKS_PER_SIDE,
  WallTileLayer,
} from './wall-placement.js';

type WallPoolSlot = {
  /** Fixed physical position in the perimeter ring (East stack 0 top = 0), independent of the break. */
  readonly canonicalDrawOrderIndex: number;
  readonly entity: Entity;
  readonly materials: WallTileMaterials;
};

export type TableWallSetup = {
  readonly setWallBreak: (
    breakOriginalSeat: OriginalSeat,
    breakStackIndexFromPlayerRight: number,
  ) => void;
  readonly setWallRemaining: (wallRemaining: number) => void;
};

function setWallTileTransform(
  entity: Entity,
  seatPosition: Vec3,
  stackIndex: number,
  layerIndex: WallTileLayer,
): void {
  entity.setLocalPosition(getWallTileLocalPosition(seatPosition, stackIndex, layerIndex));
  const euler = getWallTileLocalEulerAngles(seatPosition);
  entity.setLocalEulerAngles(euler.x, euler.y, euler.z);
}

export function createTableWall(
  sharedDiscardMeshes: SharedDiscardPondTileMeshes,
  getSeatAnchor: (originalSeat: OriginalSeat) => Entity,
): TableWallSetup {
  const pool: WallPoolSlot[] = [];
  const layers = [WallTileLayer.Bottom, WallTileLayer.Top];

  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const sideIndex = getCompassOrderIndexForOriginalSeat(originalSeat);
    const seatPosition = getCompassSeatWorldPosition(originalSeat);
    const seatAnchor = getSeatAnchor(originalSeat);
    for (let stackIndex = 0; stackIndex < WALL_STACKS_PER_SIDE; stackIndex += 1) {
      for (const layerIndex of layers) {
        const build = createWallTile3D(sharedDiscardMeshes);
        const entity = build.root;
        entity.name = `wall-${originalSeat}-${stackIndex}-${layerIndex}`;
        entity.enabled = false;
        setWallTileTransform(entity, seatPosition, stackIndex, layerIndex);
        seatAnchor.addChild(entity);
        pool.push({
          canonicalDrawOrderIndex: getWallDrawOrderIndex(sideIndex, stackIndex, layerIndex),
          entity,
          materials: build.materials,
        });
      }
    }
  }

  let wallBreakRotationOffset = 0;

  function setWallBreak(
    breakOriginalSeat: OriginalSeat,
    breakStackIndexFromPlayerRight: number,
  ): void {
    wallBreakRotationOffset = getWallBreakRotationOffset(
      getCompassOrderIndexForOriginalSeat(breakOriginalSeat),
      breakStackIndexFromPlayerRight,
    );
  }

  /**
   * @param wallRemaining Live tiles left to draw, counting from right after the break (same
   * number as `kyoku.wallRemaining`); the dealt starting hands are already drawn from that point,
   * so the wall shows missing tiles starting at the break as soon as the hand is dealt.
   */
  function setWallRemaining(wallRemaining: number): void {
    const tilesDrawnFromLiveWall = WALL_SLOT_COUNT - wallRemaining;
    for (const poolSlot of pool) {
      const drawOrderIndex = getWallSlotDrawOrderIndexFromBreak(
        poolSlot.canonicalDrawOrderIndex,
        wallBreakRotationOffset,
      );
      poolSlot.entity.enabled = isWallSlotRemaining(drawOrderIndex, tilesDrawnFromLiveWall);
    }
  }

  return { setWallBreak, setWallRemaining };
}
