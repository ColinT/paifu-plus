import { type AppBase, Entity, MeshInstance, type Mesh } from 'playcanvas';
import {
  createHandTileBackMaterial,
  createHandTileTopCreamMaterial,
} from './hand-tile-materials.js';
import { createRoundedPrismBandedWallMeshes } from './create-rounded-prism-mesh.js';
import {
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_THICKNESS,
  DISCARD_TILE_WORLD_WIDTH,
} from './table-world-layout.js';

const DISCARD_TILE_CORNER_RADIUS_FRACTION = 0.16;
const DISCARD_TILE_CORNER_SEGMENT_COUNT = 8;

/** Avoid z-fighting with the cream top cap without opening a visible gap. */
const DISCARD_TILE_TOP_FACE_LIFT = 0.0002;

export type DiscardPondTile3DBuild = {
  readonly root: Entity;
  readonly topFaceEntity: Entity;
};

export type SharedDiscardPondTileMeshes = {
  readonly lowerBodyMesh: Mesh;
  readonly upperBodyMesh: Mesh;
  readonly topFaceMesh: Mesh;
};

export function createDiscardPondTile3D(
  application: AppBase,
  sharedMeshes: SharedDiscardPondTileMeshes,
): DiscardPondTile3DBuild {
  void application;
  const root = new Entity('discard-tile-3d');

  const bodyEntity = new Entity('body');
  bodyEntity.addComponent('render', {
    meshInstances: [
      new MeshInstance(sharedMeshes.lowerBodyMesh, createHandTileBackMaterial()),
      new MeshInstance(sharedMeshes.upperBodyMesh, createHandTileTopCreamMaterial()),
    ],
  });
  root.addChild(bodyEntity);

  const topFaceEntity = new Entity('top-face');
  topFaceEntity.setLocalPosition(0, DISCARD_TILE_WORLD_DEPTH + DISCARD_TILE_TOP_FACE_LIFT, 0);
  topFaceEntity.addComponent('render', {
    meshInstances: [new MeshInstance(sharedMeshes.topFaceMesh, createHandTileTopCreamMaterial())],
  });
  root.addChild(topFaceEntity);

  return { root, topFaceEntity };
}

/**
 * Standing discard: face height along +Y, narrow thickness on the felt (width × thickness
 * footprint). Side walls show 8:2 cream-to-caramel from the bottom edge up.
 */
export function createSharedDiscardPondTileMeshes(
  application: AppBase,
): SharedDiscardPondTileMeshes {
  const banded = createRoundedPrismBandedWallMeshes(
    application.graphicsDevice,
    DISCARD_TILE_WORLD_WIDTH,
    DISCARD_TILE_WORLD_THICKNESS,
    DISCARD_TILE_WORLD_DEPTH,
    DISCARD_TILE_CORNER_RADIUS_FRACTION,
    DISCARD_TILE_CORNER_SEGMENT_COUNT,
  );
  return {
    lowerBodyMesh: banded.lowerMesh,
    upperBodyMesh: banded.upperMesh,
    topFaceMesh: banded.topFaceMesh,
  };
}
