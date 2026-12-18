import { Entity, MeshInstance, type Mesh, StandardMaterial } from 'playcanvas';
import type { DiscardPondTileBodyMaterials } from './discard-pond-tile-body-materials.js';
import type { WallTileMaterials } from './set-wall-tile-materials.js';

export type SharedDiscardPondTileMeshBuffers = {
  readonly lowerBodyMesh: Mesh;
  readonly bottomBodyMesh: Mesh;
  readonly upperBodyMesh: Mesh;
  readonly topFaceMesh: Mesh;
};

/** Face-up on felt: discard side bands plus a textured or cream top face (default pond layout). */
export function applyDiscardPondTileFaceUpOnFeltRender(
  bodyEntity: Entity,
  topFaceEntity: Entity,
  sharedMeshes: SharedDiscardPondTileMeshBuffers,
  bodyMaterials: DiscardPondTileBodyMaterials,
  topFaceMaterial: StandardMaterial,
): void {
  const bodyRender = bodyEntity.render;
  if (bodyRender !== undefined) {
    bodyRender.meshInstances = [
      new MeshInstance(sharedMeshes.lowerBodyMesh, bodyMaterials.sideCaramelMaterial),
      new MeshInstance(sharedMeshes.bottomBodyMesh, bodyMaterials.sideCaramelMaterial),
      new MeshInstance(sharedMeshes.upperBodyMesh, bodyMaterials.sideCreamMaterial),
    ];
  }
  const topFaceRender = topFaceEntity.render;
  if (topFaceRender !== undefined) {
    topFaceRender.meshInstances = [new MeshInstance(sharedMeshes.topFaceMesh, topFaceMaterial)];
  }
}

/** Face-down on felt with caramel cap up — same mesh/material pairing as wall stacks. */
export function applyDiscardPondTileFaceDownCaramelUpRender(
  bodyEntity: Entity,
  topFaceEntity: Entity,
  sharedMeshes: SharedDiscardPondTileMeshBuffers,
  wallMaterials: WallTileMaterials,
): void {
  const bodyRender = bodyEntity.render;
  if (bodyRender !== undefined) {
    bodyRender.meshInstances = [
      new MeshInstance(sharedMeshes.lowerBodyMesh, wallMaterials.sideCaramelMaterial),
      new MeshInstance(sharedMeshes.upperBodyMesh, wallMaterials.sideCreamMaterial),
      new MeshInstance(sharedMeshes.bottomBodyMesh, wallMaterials.topCaramelMaterial),
    ];
  }
  const topFaceRender = topFaceEntity.render;
  if (topFaceRender !== undefined) {
    topFaceRender.meshInstances = [
      new MeshInstance(sharedMeshes.topFaceMesh, wallMaterials.undersideFaceMaterial),
    ];
  }
}
