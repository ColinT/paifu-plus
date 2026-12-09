import { type AppBase, Entity, MeshInstance, type StandardMaterial } from 'playcanvas';
import {
  createDiscardPondTile3D,
  type SharedDiscardPondTileMeshes,
} from './create-discard-pond-tile-3d.js';
import { createHandTileTopCreamMaterial } from './hand-tile-materials.js';
import { WALL_TILE_CARAMEL_UP_PITCH_DEGREES } from './wall-placement.js';

export type WallTile3DBuild = {
  readonly root: Entity;
  readonly topFaceMaterial: StandardMaterial;
};

/** Same mesh and body materials as discard pond; top face counter-rotates when the wall flips. */
export function createWallTile3D(
  application: AppBase,
  sharedMeshes: SharedDiscardPondTileMeshes,
): WallTile3DBuild {
  const build = createDiscardPondTile3D(application, sharedMeshes);
  const topFaceMaterial = createHandTileTopCreamMaterial();
  build.topFaceEntity.setLocalEulerAngles(WALL_TILE_CARAMEL_UP_PITCH_DEGREES, 0, 0);
  const topFaceRender = build.topFaceEntity.render;
  if (topFaceRender !== undefined) {
    topFaceRender.meshInstances = [new MeshInstance(sharedMeshes.topFaceMesh, topFaceMaterial)];
  }
  build.root.name = 'wall-tile-3d';
  return { root: build.root, topFaceMaterial };
}
