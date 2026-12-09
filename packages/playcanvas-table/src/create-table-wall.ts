import { type AppBase, Entity, type Vec3 } from 'playcanvas';
import type { SharedDiscardPondTileMeshes } from './create-discard-pond-tile-3d.js';
import { COMPASS_SEAT_WORLD_POSITIONS } from './table-world-layout.js';
import { createWallTile3D } from './create-wall-tile-3d.js';
import { applyWallTileMaterials, type WallTileMaterials } from './apply-wall-tile-materials.js';
import { getWallTileTuningValues } from './table-wall-tile-tuning.js';
import {
  getWallBreakRotationOffset,
  getWallDrawOrderIndex,
  getWallSlotDrawOrderIndexFromBreak,
  getWallTileLocalEulerAngles,
  getWallTileLocalPosition,
  isWallSlotRemaining,
  WALL_SIDE_COUNT,
  WALL_SLOT_COUNT,
  WALL_STACKS_PER_SIDE,
  WALL_TILE_LAYER_BOTTOM,
  WALL_TILE_LAYER_TOP,
} from './wall-placement.js';

type WallPoolSlot = {
  /** Fixed physical position in the perimeter ring (East stack 0 top = 0), independent of the break. */
  readonly canonicalDrawOrderIndex: number;
  readonly entity: Entity;
  readonly materials: WallTileMaterials;
};

export type TableWallSetup = {
  readonly setWallBreak: (breakSideIndex: number, breakStackIndexFromPlayerRight: number) => void;
  readonly setWallRemaining: (wallRemaining: number) => void;
  readonly setWallTileMaterials: () => void;
};

function applyWallTileTransform(
  entity: Entity,
  seatPosition: Vec3,
  stackIndex: number,
  layerIndex: number,
): void {
  entity.setLocalPosition(getWallTileLocalPosition(seatPosition, stackIndex, layerIndex));
  const euler = getWallTileLocalEulerAngles(seatPosition);
  entity.setLocalEulerAngles(euler.x, euler.y, euler.z);
}

export function createTableWall(
  application: AppBase,
  sharedDiscardMeshes: SharedDiscardPondTileMeshes,
  getSeatAnchor: (seatIndex: number) => Entity,
): TableWallSetup {
  const pool: WallPoolSlot[] = [];
  const layers = [WALL_TILE_LAYER_BOTTOM, WALL_TILE_LAYER_TOP];

  for (let sideIndex = 0; sideIndex < WALL_SIDE_COUNT; sideIndex += 1) {
    const seatPosition = COMPASS_SEAT_WORLD_POSITIONS[sideIndex];
    if (seatPosition === undefined) {
      throw new Error(`Wall side index ${sideIndex} is out of range.`);
    }
    const seatAnchor = getSeatAnchor(sideIndex);
    for (let stackIndex = 0; stackIndex < WALL_STACKS_PER_SIDE; stackIndex += 1) {
      for (const layerIndex of layers) {
        const build = createWallTile3D(application, sharedDiscardMeshes);
        const entity = build.root;
        entity.name = `wall-${sideIndex}-${stackIndex}-${layerIndex}`;
        entity.enabled = false;
        applyWallTileTransform(entity, seatPosition, stackIndex, layerIndex);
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

  function setWallBreak(breakSideIndex: number, breakStackIndexFromPlayerRight: number): void {
    wallBreakRotationOffset = getWallBreakRotationOffset(
      breakSideIndex,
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

  function setWallTileMaterials(): void {
    const tuning = getWallTileTuningValues();
    for (const poolSlot of pool) {
      applyWallTileMaterials(poolSlot.materials, tuning);
    }
  }

  setWallTileMaterials();

  return { setWallBreak, setWallRemaining, setWallTileMaterials };
}
