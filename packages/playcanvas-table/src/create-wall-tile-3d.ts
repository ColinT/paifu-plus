import { type AppBase, Entity, MeshInstance, type StandardMaterial } from 'playcanvas';
import {
  createDiscardPondTile3D,
  type SharedDiscardPondTileMeshes,
} from './create-discard-pond-tile-3d.js';
import { createDiscardPondBlankTopMaterial } from './hand-tile-materials.js';

export type WallTile3DBuild = {
  readonly root: Entity;
  readonly topFaceMaterial: StandardMaterial;
};

/** Same mesh and body materials as discard pond; blank top uses pond face emissive. */
export function createWallTile3D(
  application: AppBase,
  sharedMeshes: SharedDiscardPondTileMeshes,
): WallTile3DBuild {
  const build = createDiscardPondTile3D(application, sharedMeshes);
  const topFaceMaterial = createDiscardPondBlankTopMaterial();
  const topFaceRender = build.topFaceEntity.render;
  if (topFaceRender !== undefined) {
    topFaceRender.meshInstances = [new MeshInstance(sharedMeshes.topFaceMesh, topFaceMaterial)];
  }
  build.root.name = 'wall-tile-3d';
  return { root: build.root, topFaceMaterial };
}
