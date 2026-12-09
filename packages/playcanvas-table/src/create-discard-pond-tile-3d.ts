import { type AppBase, Entity, MeshInstance, type Mesh } from 'playcanvas';
import { createHandTileTopCreamMaterial } from './hand-tile-materials.js';
import {
  createDiscardPondTileBodyMaterials,
  type DiscardPondTileBodyMaterials,
} from './discard-pond-tile-body-materials.js';
import {
  DiscardPondTileRootEntityName,
  FaceDownBevelTileChildEntityName,
} from './face-down-bevel-tile-entity-name.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import { createBeveledDiscardTileMeshes } from './create-beveled-box-mesh.js';
import {
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_THICKNESS,
  DISCARD_TILE_WORLD_WIDTH,
} from './table-world-layout.js';

/** Tiny lift for depth bias; cap shares the wall footprint so gaps stay invisible. */
export const DISCARD_TILE_TOP_FACE_LIFT = 0.0002;

export type DiscardPondTile3DBuild = {
  readonly root: Entity;
  readonly bodyEntity: Entity;
  readonly topFaceEntity: Entity;
  readonly bodyMaterials: DiscardPondTileBodyMaterials;
};

export type SharedDiscardPondTileMeshes = {
  readonly lowerBodyMesh: Mesh;
  readonly bottomBodyMesh: Mesh;
  readonly upperBodyMesh: Mesh;
  readonly topFaceMesh: Mesh;
};

export function createDiscardPondTile3D(
  application: AppBase,
  sharedMeshes: SharedDiscardPondTileMeshes,
): DiscardPondTile3DBuild {
  void application;
  const root = new Entity(DiscardPondTileRootEntityName.Root);
  const bodyMaterials = createDiscardPondTileBodyMaterials();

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
  topFaceEntity.setLocalPosition(0, DISCARD_TILE_TOP_FACE_LIFT, 0);
  topFaceEntity.addComponent(PlayCanvasEntityComponentName.Render, {
    meshInstances: [new MeshInstance(sharedMeshes.topFaceMesh, createHandTileTopCreamMaterial())],
  });
  root.addChild(topFaceEntity);

  return { root, bodyEntity, topFaceEntity, bodyMaterials };
}

/**
 * Face-up discard on the felt (width × face-depth footprint, thin vertical thickness).
 * Beveled box (all edges); side walls 8:2 cream-to-caramel from the bottom edge up.
 */
export function createSharedDiscardPondTileMeshes(
  application: AppBase,
): SharedDiscardPondTileMeshes {
  const banded = createBeveledDiscardTileMeshes(
    application.graphicsDevice,
    DISCARD_TILE_WORLD_WIDTH,
    DISCARD_TILE_WORLD_THICKNESS,
    DISCARD_TILE_WORLD_DEPTH,
  );
  return {
    lowerBodyMesh: banded.lowerMesh,
    bottomBodyMesh: banded.bottomMesh,
    upperBodyMesh: banded.upperMesh,
    topFaceMesh: banded.topFaceMesh,
  };
}
