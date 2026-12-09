import { type AppBase, Entity, MeshInstance, type StandardMaterial } from 'playcanvas';
import {
  DISCARD_TILE_TOP_FACE_LIFT,
  type SharedDiscardPondTileMeshes,
} from './create-discard-pond-tile-3d.js';
import {
  createWallTileTopCaramelMaterial,
  createWallTileSideCreamMaterial,
  createWallTileTopFaceMaterial,
} from './apply-wall-tile-materials.js';

export type WallTile3DBuild = {
  readonly root: Entity;
  readonly topCaramelMaterial: StandardMaterial;
  readonly sideCreamMaterial: StandardMaterial;
  readonly topFaceMaterial: StandardMaterial;
};

/** Same meshes as discard pond; three independent wall materials (top caramel, side cream, underside face). */
export function createWallTile3D(
  application: AppBase,
  sharedMeshes: SharedDiscardPondTileMeshes,
): WallTile3DBuild {
  void application;
  const topCaramelMaterial = createWallTileTopCaramelMaterial();
  const sideCreamMaterial = createWallTileSideCreamMaterial();
  const topFaceMaterial = createWallTileTopFaceMaterial();

  const root = new Entity('wall-tile-3d');

  const bodyEntity = new Entity('body');
  bodyEntity.addComponent('render', {
    meshInstances: [
      new MeshInstance(sharedMeshes.lowerBodyMesh, topCaramelMaterial),
      new MeshInstance(sharedMeshes.upperBodyMesh, sideCreamMaterial),
    ],
  });
  root.addChild(bodyEntity);

  const topFaceEntity = new Entity('top-face');
  topFaceEntity.setLocalPosition(0, DISCARD_TILE_TOP_FACE_LIFT, 0);
  topFaceEntity.addComponent('render', {
    meshInstances: [new MeshInstance(sharedMeshes.topFaceMesh, topFaceMaterial)],
  });
  root.addChild(topFaceEntity);

  return { root, topCaramelMaterial, sideCreamMaterial, topFaceMaterial };
}
