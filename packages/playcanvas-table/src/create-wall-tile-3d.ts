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
  readonly TopCaramelMaterial: StandardMaterial;
  readonly SideCreamMaterial: StandardMaterial;
  readonly topFaceMaterial: StandardMaterial;
};

/** Same meshes as discard pond; three independent wall materials (side caramel, top caramel, top face). */
export function createWallTile3D(
  application: AppBase,
  sharedMeshes: SharedDiscardPondTileMeshes,
): WallTile3DBuild {
  void application;
  const TopCaramelMaterial = createWallTileTopCaramelMaterial();
  const SideCreamMaterial = createWallTileSideCreamMaterial();
  const topFaceMaterial = createWallTileTopFaceMaterial();

  const root = new Entity('wall-tile-3d');

  const bodyEntity = new Entity('body');
  bodyEntity.addComponent('render', {
    meshInstances: [
      new MeshInstance(sharedMeshes.lowerBodyMesh, TopCaramelMaterial),
      new MeshInstance(sharedMeshes.upperBodyMesh, SideCreamMaterial),
    ],
  });
  root.addChild(bodyEntity);

  const topFaceEntity = new Entity('top-face');
  topFaceEntity.setLocalPosition(0, DISCARD_TILE_TOP_FACE_LIFT, 0);
  topFaceEntity.addComponent('render', {
    meshInstances: [new MeshInstance(sharedMeshes.topFaceMesh, topFaceMaterial)],
  });
  root.addChild(topFaceEntity);

  return { root, TopCaramelMaterial, SideCreamMaterial, topFaceMaterial };
}
