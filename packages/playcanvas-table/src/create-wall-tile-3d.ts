import { Entity, MeshInstance, type StandardMaterial } from 'playcanvas';
import type { SharedDiscardPondTileMeshes } from './create-discard-pond-tile-3d.js';

/** Concealed wall tile body (no face texture). Root rotation matches discard pond. */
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

  return root;
}
