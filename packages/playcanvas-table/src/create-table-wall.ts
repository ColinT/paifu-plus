import { type AppBase, Entity } from 'playcanvas';
import {
  createDiscardTileSideCaramelMaterial,
  createDiscardTileSideCreamMaterial,
} from './hand-tile-materials.js';
import { COMPASS_SEAT_WORLD_POSITIONS } from './table-world-layout.js';
import { createSharedWallTileMeshes, createWallTile3D } from './create-wall-tile-3d.js';
import {
  getWallDrawOrderIndex,
  getWallStackCenterWorldXZ,
  getWallTileWorldY,
  isWallSlotRemaining,
  WALL_TILE_LOOK_AT_TARGET,
  WALL_SIDE_COUNT,
  WALL_STACKS_PER_SIDE,
  WALL_TILE_LAYER_BOTTOM,
  WALL_TILE_LAYER_TOP,
} from './wall-placement.js';

type WallPoolSlot = {
  readonly drawOrderIndex: number;
  readonly entity: Entity;
};

export type TableWallSetup = {
  readonly setWallRemaining: (wallRemaining: number) => void;
};

export function createTableWall(application: AppBase): TableWallSetup {
  const root = new Entity('table-wall');
  application.root.addChild(root);

  const sharedMeshes = createSharedWallTileMeshes(application);
  const caramelMaterial = createDiscardTileSideCaramelMaterial();
  const creamMaterial = createDiscardTileSideCreamMaterial();
  const pool: WallPoolSlot[] = [];
  const layers = [WALL_TILE_LAYER_BOTTOM, WALL_TILE_LAYER_TOP];

  for (let sideIndex = 0; sideIndex < WALL_SIDE_COUNT; sideIndex += 1) {
    const seatPosition = COMPASS_SEAT_WORLD_POSITIONS[sideIndex];
    if (seatPosition === undefined) {
      throw new Error(`Wall side index ${sideIndex} is out of range.`);
    }
    for (let stackIndex = 0; stackIndex < WALL_STACKS_PER_SIDE; stackIndex += 1) {
      const center = getWallStackCenterWorldXZ(stackIndex, seatPosition.x, seatPosition.z);
      for (const layerIndex of layers) {
        const entity = createWallTile3D(sharedMeshes, caramelMaterial, creamMaterial);
        entity.name = `wall-${sideIndex}-${stackIndex}-${layerIndex}`;
        entity.enabled = false;
        const worldY = getWallTileWorldY(layerIndex);
        entity.setPosition(center.x, worldY, center.z);
        entity.lookAt(WALL_TILE_LOOK_AT_TARGET.x, worldY, WALL_TILE_LOOK_AT_TARGET.z);
        root.addChild(entity);
        pool.push({
          drawOrderIndex: getWallDrawOrderIndex(sideIndex, stackIndex, layerIndex),
          entity,
        });
      }
    }
  }

  function setWallRemaining(wallRemaining: number): void {
    for (const poolSlot of pool) {
      poolSlot.entity.enabled = isWallSlotRemaining(poolSlot.drawOrderIndex, wallRemaining);
    }
  }

  return { setWallRemaining };
}
