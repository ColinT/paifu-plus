import { Entity, MeshInstance, type StandardMaterial } from 'playcanvas';
import type { SharedDiscardPondTileMeshes } from './create-discard-pond-tile-3d.js';
import { WALL_TILE_BODY_STAND_PITCH_DEGREES } from './wall-placement.js';

/** Standing concealed wall tile (no face texture). Root uses discard pond yaw; body pitches from face-up. */
export function createWallTile3D(
  sharedMeshes: SharedDiscardPondTileMeshes,
  caramelMaterial: StandardMaterial,
  creamMaterial: StandardMaterial,
): Entity {
  const root = new Entity('wall-tile-3d');

  const bodyEntity = new Entity('body');
  bodyEntity.setLocalEulerAngles(WALL_TILE_BODY_STAND_PITCH_DEGREES, 0, 0);
  bodyEntity.addComponent('render', {
    meshInstances: [
      new MeshInstance(sharedMeshes.lowerBodyMesh, caramelMaterial),
      new MeshInstance(sharedMeshes.upperBodyMesh, creamMaterial),
    ],
  });
  root.addChild(bodyEntity);

  return root;
}
