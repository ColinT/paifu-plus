import { Entity, MeshInstance, type StandardMaterial } from 'playcanvas';
import type { SharedDiscardPondTileMeshes } from './create-discard-pond-tile-3d.js';

/** Standing concealed wall tile (no face texture). Entity origin is the felt contact. */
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
