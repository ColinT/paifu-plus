import { type AppBase, Entity, type StandardMaterial } from 'playcanvas';
import { createSharedDiscardPondTileMeshes } from './create-discard-pond-tile-3d.js';
import {
  COMPASS_SEAT_WORLD_POSITIONS,
  getDiscardPondTileEulerAnglesForSeat,
} from './table-world-layout.js';
import { createWallTile3D } from './create-wall-tile-3d.js';
import {
  applyDiscardPondTileBodyMaterials,
  setDiscardPondBlankTopMaterial,
} from './hand-tile-materials.js';
import { getDiscardPondTileBodyMaterials } from './get-discard-pond-tile-body-materials.js';
import {
  getWallDrawOrderIndex,
  getWallStackCenterWorldXZ,
  getWallTileWorldY,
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

export function createTableWall(application: AppBase): TableWallSetup {
  const root = new Entity('table-wall');
  application.root.addChild(root);

  const sharedMeshes = createSharedDiscardPondTileMeshes(application);
  const pool: WallPoolSlot[] = [];
  const layers = [WALL_TILE_LAYER_BOTTOM, WALL_TILE_LAYER_TOP];

  for (let sideIndex = 0; sideIndex < WALL_SIDE_COUNT; sideIndex += 1) {
    const seatPosition = COMPASS_SEAT_WORLD_POSITIONS[sideIndex];
    if (seatPosition === undefined) {
      throw new Error(`Wall side index ${sideIndex} is out of range.`);
    }
    const eulerAngles = getDiscardPondTileEulerAnglesForSeat(seatPosition);
    for (let stackIndex = 0; stackIndex < WALL_STACKS_PER_SIDE; stackIndex += 1) {
      const center = getWallStackCenterWorldXZ(stackIndex, seatPosition.x, seatPosition.z);
      for (const layerIndex of layers) {
        const build = createWallTile3D(application, sharedMeshes);
        const entity = build.root;
        entity.name = `wall-${sideIndex}-${stackIndex}-${layerIndex}`;
        entity.enabled = false;
        entity.setPosition(center.x, getWallTileWorldY(layerIndex), center.z);
        entity.setEulerAngles(eulerAngles.x, eulerAngles.y, eulerAngles.z);
        root.addChild(entity);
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
    for (const poolSlot of pool) {
      setDiscardPondBlankTopMaterial(poolSlot.topFaceMaterial);
      const bodyMaterials = getDiscardPondTileBodyMaterials(poolSlot.entity);
      applyDiscardPondTileBodyMaterials(bodyMaterials.caramelMaterial, bodyMaterials.creamMaterial);
    }
  }

  setWallTileMaterials();

  return { setWallRemaining, setWallTileMaterials };
}
