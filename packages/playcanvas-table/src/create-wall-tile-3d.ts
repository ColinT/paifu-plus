import { Entity, MeshInstance, type StandardMaterial } from 'playcanvas';
import {
  DISCARD_TILE_TOP_FACE_LIFT,
  type SharedDiscardPondTileMeshes,
} from './create-discard-pond-tile-3d.js';
import { createHandTileTopCreamMaterial } from './hand-tile-materials.js';

/** Concealed wall tile (blank cream top). Root rotation matches discard pond. */
export function createWallTile3D(
  sharedMeshes: SharedDiscardPondTileMeshes,
  caramelMaterial: StandardMaterial,
  creamMaterial: StandardMaterial,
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
  topFaceEntity.setLocalPosition(0, DISCARD_TILE_TOP_FACE_LIFT, 0);
  topFaceEntity.addComponent('render', {
    meshInstances: [new MeshInstance(sharedMeshes.topFaceMesh, createHandTileTopCreamMaterial())],
  });
  root.addChild(topFaceEntity);

  return root;
}
