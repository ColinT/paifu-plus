import { type AppBase, Entity, type StandardMaterial, type Vec3 } from 'playcanvas';
import type { SharedDiscardPondTileMeshes } from './create-discard-pond-tile-3d.js';
import { COMPASS_SEAT_WORLD_POSITIONS } from './table-world-layout.js';
import { createWallTile3D } from './create-wall-tile-3d.js';
import {
  applyWallTileBodyMaterials,
  applyWallTileTopMaterial,
} from './apply-wall-tile-materials.js';
import { getWallTileTuningValues } from './table-wall-tile-tuning.js';
import { getDiscardPondTileBodyMaterials } from './get-discard-pond-tile-body-materials.js';
import {
  getWallDrawOrderIndex,
  getWallTileLocalEulerAngles,
  getWallTileLocalPosition,
  isWallSlotRemaining,
  WALL_SIDE_COUNT,
  WALL_STACKS_PER_SIDE,
  WALL_TILE_LAYER_BOTTOM,
  WALL_TILE_LAYER_TOP,
} from './wall-placement.js';

type WallPoolSlot = {
  readonly drawOrderIndex: number;
  readonly entity: Entity;
  readonly topFaceMaterial: StandardMaterial;
};

export type TableWallSetup = {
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
          drawOrderIndex: getWallDrawOrderIndex(sideIndex, stackIndex, layerIndex),
          entity,
          topFaceMaterial: build.topFaceMaterial,
        });
      }
    }
  }

  function setWallRemaining(wallRemaining: number): void {
    for (const poolSlot of pool) {
      poolSlot.entity.enabled = isWallSlotRemaining(poolSlot.drawOrderIndex, wallRemaining);
    }
  }

  function setWallTileMaterials(): void {
    const tuning = getWallTileTuningValues();
    for (const poolSlot of pool) {
      applyWallTileTopMaterial(poolSlot.topFaceMaterial, tuning);
      const bodyMaterials = getDiscardPondTileBodyMaterials(poolSlot.entity);
      applyWallTileBodyMaterials(
        bodyMaterials.caramelMaterial,
        bodyMaterials.creamMaterial,
        tuning,
      );
    }
  }

  setWallTileMaterials();

  return { setWallRemaining, setWallTileMaterials };
}
