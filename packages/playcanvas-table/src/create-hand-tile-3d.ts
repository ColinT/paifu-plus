import { type AppBase, Entity, MeshInstance, type Texture } from 'playcanvas';
import {
  DISCARD_TILE_TOP_FACE_LIFT,
  type SharedDiscardPondTileMeshes,
} from './create-discard-pond-tile-3d.js';
import {
  createSeatHandTileBodyMaterials,
  type SeatHandTileBodyMaterials,
} from './discard-pond-tile-body-materials.js';
import { FaceDownBevelTileChildEntityName } from './face-down-bevel-tile-entity-name.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import {
  createHandTileFaceMaterial,
  createHandTileTopCreamMaterial,
} from './hand-tile-materials.js';

/** Same meshes as discard pond and wall (face-up footprint; rotation stands the tile). */
export type SharedSeatHandTileMeshes = SharedDiscardPondTileMeshes;

export type SeatHandTile3DBuild = {
  readonly root: Entity;
  readonly bodyMaterials: SeatHandTileBodyMaterials;
  readonly topFaceEntity: Entity;
};

export function createSeatHandTile3D(
  application: AppBase,
  sharedMeshes: SharedSeatHandTileMeshes,
): SeatHandTile3DBuild {
  void application;
  const bodyMaterials = createSeatHandTileBodyMaterials();
  const root = new Entity('seat-hand-tile-3d');

  const bodyEntity = new Entity(FaceDownBevelTileChildEntityName.Body);
  bodyEntity.addComponent(PlayCanvasEntityComponentName.Render, {
    meshInstances: [
      new MeshInstance(sharedMeshes.lowerBodyMesh, bodyMaterials.sideCaramelMaterial),
      new MeshInstance(sharedMeshes.bottomBodyMesh, bodyMaterials.flatBackMaterial),
      new MeshInstance(sharedMeshes.upperBodyMesh, bodyMaterials.sideCreamMaterial),
    ],
  });
  root.addChild(bodyEntity);

  const topFaceEntity = new Entity(FaceDownBevelTileChildEntityName.TopFace);
  topFaceEntity.setLocalPosition(0, DISCARD_TILE_TOP_FACE_LIFT, 0);
  topFaceEntity.addComponent(PlayCanvasEntityComponentName.Render, {
    meshInstances: [new MeshInstance(sharedMeshes.topFaceMesh, createHandTileTopCreamMaterial())],
  });
  root.addChild(topFaceEntity);

  return { root, bodyMaterials, topFaceEntity };
}

export function setSeatHandTileTopFaceTexture(
  topFaceEntity: Entity,
  sharedMeshes: SharedSeatHandTileMeshes,
  texture: Texture,
  isDiscardable: boolean,
): void {
  const material = createHandTileFaceMaterial(texture, isDiscardable);
  const topFaceRender = topFaceEntity.render;
  if (topFaceRender !== undefined) {
    topFaceRender.meshInstances = [new MeshInstance(sharedMeshes.topFaceMesh, material)];
  }
}

export function setSeatHandTileTopFaceHidden(
  topFaceEntity: Entity,
  sharedMeshes: SharedSeatHandTileMeshes,
): void {
  const material = createHandTileTopCreamMaterial();
  const topFaceRender = topFaceEntity.render;
  if (topFaceRender !== undefined) {
    topFaceRender.meshInstances = [new MeshInstance(sharedMeshes.topFaceMesh, material)];
  }
}
