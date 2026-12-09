import { Entity, MeshInstance, type AppBase, type Mesh, type StandardMaterial } from 'playcanvas';
import { createBeveledDiscardTileMeshes } from './create-beveled-box-mesh.js';
import {
  WALL_TILE_WORLD_DEPTH,
  WALL_TILE_WORLD_HEIGHT,
  WALL_TILE_WORLD_WIDTH,
} from './wall-placement.js';

export type SharedWallTileMeshes = {
  readonly lowerBodyMesh: Mesh;
  readonly upperBodyMesh: Mesh;
  readonly topFaceMesh: Mesh;
};

export function createSharedWallTileMeshes(application: AppBase): SharedWallTileMeshes {
  const banded = createBeveledDiscardTileMeshes(
    application.graphicsDevice,
    WALL_TILE_WORLD_WIDTH,
    WALL_TILE_WORLD_HEIGHT,
    WALL_TILE_WORLD_DEPTH,
  );
  return {
    lowerBodyMesh: banded.lowerMesh,
    upperBodyMesh: banded.upperMesh,
    topFaceMesh: banded.topFaceMesh,
  };
}

/** Standing concealed wall tile (no face texture). Entity origin is the felt contact. */
export function createWallTile3D(
  sharedMeshes: SharedWallTileMeshes,
  caramelMaterial: StandardMaterial,
  creamMaterial: StandardMaterial,
  topMaterial: StandardMaterial,
): Entity {
  const root = new Entity('wall-tile-3d');

  const bodyEntity = new Entity('body');
  bodyEntity.addComponent('render', {
    meshInstances: [
      new MeshInstance(sharedMeshes.lowerBodyMesh, caramelMaterial),
      new MeshInstance(sharedMeshes.upperBodyMesh, creamMaterial),
    ],
  });
  root.addChild(bodyEntity);

  const topFaceEntity = new Entity('top-face');
  topFaceEntity.addComponent('render', {
    meshInstances: [new MeshInstance(sharedMeshes.topFaceMesh, topMaterial)],
  });
  root.addChild(topFaceEntity);

  return root;
}
