import { type AppBase, Entity, MeshInstance, type Mesh, type Texture } from 'playcanvas';
import { createBeveledDiscardTileMeshes } from './create-beveled-box-mesh.js';
import {
  createDiscardPondTileBodyMaterials,
  type DiscardPondTileBodyMaterials,
} from './discard-pond-tile-body-materials.js';
import { FaceDownBevelTileChildEntityName } from './face-down-bevel-tile-entity-name.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import { createHandTileBackMaterial, createHandTileFaceMaterial } from './hand-tile-materials.js';
import {
  SEAT_HAND_TILE_WORLD_FACE_HEIGHT,
  SEAT_HAND_TILE_WORLD_THICKNESS,
  SEAT_HAND_TILE_WORLD_WIDTH,
} from './seat-hand-placement.js';

export type SharedSeatHandTileMeshes = {
  readonly lowerBodyMesh: Mesh;
  readonly bottomBodyMesh: Mesh;
  readonly upperBodyMesh: Mesh;
  readonly topFaceMesh: Mesh;
};

export type SeatHandTile3DBuild = {
  readonly root: Entity;
  readonly bodyMaterials: DiscardPondTileBodyMaterials;
  readonly topFaceEntity: Entity;
};

export function createSharedSeatHandTileMeshes(application: AppBase): SharedSeatHandTileMeshes {
  const banded = createBeveledDiscardTileMeshes(
    application.graphicsDevice,
    SEAT_HAND_TILE_WORLD_WIDTH,
    SEAT_HAND_TILE_WORLD_FACE_HEIGHT,
    SEAT_HAND_TILE_WORLD_THICKNESS,
  );
  return {
    lowerBodyMesh: banded.lowerMesh,
    bottomBodyMesh: banded.bottomMesh,
    upperBodyMesh: banded.upperMesh,
    topFaceMesh: banded.topFaceMesh,
  };
}

export function createSeatHandTile3D(
  application: AppBase,
  sharedMeshes: SharedSeatHandTileMeshes,
): SeatHandTile3DBuild {
  void application;
  const bodyMaterials = createDiscardPondTileBodyMaterials();
  const root = new Entity('seat-hand-tile-3d');

  const bodyEntity = new Entity(FaceDownBevelTileChildEntityName.Body);
  bodyEntity.addComponent(PlayCanvasEntityComponentName.Render, {
    meshInstances: [
      new MeshInstance(sharedMeshes.lowerBodyMesh, bodyMaterials.sideCaramelMaterial),
      new MeshInstance(sharedMeshes.bottomBodyMesh, bodyMaterials.sideCaramelMaterial),
      new MeshInstance(sharedMeshes.upperBodyMesh, bodyMaterials.sideCreamMaterial),
    ],
  });
  root.addChild(bodyEntity);

  const topFaceEntity = new Entity(FaceDownBevelTileChildEntityName.TopFace);
  const backMaterial = createHandTileBackMaterial();
  topFaceEntity.addComponent(PlayCanvasEntityComponentName.Render, {
    meshInstances: [new MeshInstance(sharedMeshes.topFaceMesh, backMaterial)],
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
  const material = createHandTileBackMaterial();
  const topFaceRender = topFaceEntity.render;
  if (topFaceRender !== undefined) {
    topFaceRender.meshInstances = [new MeshInstance(sharedMeshes.topFaceMesh, material)];
  }
}
