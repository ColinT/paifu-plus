import { type AppBase, Entity, MeshInstance, type StandardMaterial } from 'playcanvas';
import {
  DISCARD_TILE_TOP_FACE_LIFT,
  type SharedDiscardPondTileMeshes,
} from './create-discard-pond-tile-3d.js';
import {
  createWallTileSideCaramelMaterial,
  createWallTileSideTopMaterial,
  createWallTileTopMaterial,
} from './apply-wall-tile-materials.js';

export type WallTile3DBuild = {
  readonly root: Entity;
  readonly topFaceMaterial: StandardMaterial;
};

/** Same meshes as discard pond; materials come only from wall tile tuning. */
export function createWallTile3D(
  application: AppBase,
  sharedMeshes: SharedDiscardPondTileMeshes,
): WallTile3DBuild {
  void application;
  const root = new Entity('wall-tile-3d');

  const bodyEntity = new Entity('body');
  bodyEntity.addComponent('render', {
    meshInstances: [
      new MeshInstance(sharedMeshes.lowerBodyMesh, createWallTileSideCaramelMaterial()),
      new MeshInstance(sharedMeshes.upperBodyMesh, createWallTileSideTopMaterial()),
    ],
  });
  root.addChild(bodyEntity);

  const topFaceMaterial = createWallTileTopMaterial();
  const topFaceEntity = new Entity('top-face');
  topFaceEntity.setLocalPosition(0, DISCARD_TILE_TOP_FACE_LIFT, 0);
  topFaceEntity.addComponent('render', {
    meshInstances: [new MeshInstance(sharedMeshes.topFaceMesh, topFaceMaterial)],
  });
  root.addChild(topFaceEntity);

  return { root, topFaceMaterial };
}
