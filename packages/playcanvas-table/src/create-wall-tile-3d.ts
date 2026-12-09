import { type AppBase, Entity, MeshInstance } from 'playcanvas';
import {
  DISCARD_TILE_TOP_FACE_LIFT,
  type SharedDiscardPondTileMeshes,
} from './create-discard-pond-tile-3d.js';
import { createWallTileMaterials, type WallTileMaterials } from './apply-wall-tile-materials.js';
import {
  FaceDownBevelTileChildEntityName,
  WallTileRootEntityName,
} from './face-down-bevel-tile-entity-name.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';

export type WallTile3DBuild = {
  readonly root: Entity;
  readonly materials: WallTileMaterials;
};

/**
 * Same meshes as discard pond; four independent wall materials: top caramel (flat cap), side
 * caramel (band), side cream (upper sides), underside face (hidden cap).
 */
export function createWallTile3D(
  application: AppBase,
  sharedMeshes: SharedDiscardPondTileMeshes,
): WallTile3DBuild {
  void application;
  const materials = createWallTileMaterials();

  const root = new Entity(WallTileRootEntityName.Root);

  const bodyEntity = new Entity(FaceDownBevelTileChildEntityName.Body);
  bodyEntity.addComponent(PlayCanvasEntityComponentName.Render, {
    meshInstances: [
      new MeshInstance(sharedMeshes.lowerBodyMesh, materials.sideCaramelMaterial),
      new MeshInstance(sharedMeshes.upperBodyMesh, materials.sideCreamMaterial),
      new MeshInstance(sharedMeshes.bottomBodyMesh, materials.topCaramelMaterial),
    ],
  });
  root.addChild(bodyEntity);

  const topFaceEntity = new Entity(FaceDownBevelTileChildEntityName.TopFace);
  topFaceEntity.setLocalPosition(0, DISCARD_TILE_TOP_FACE_LIFT, 0);
  topFaceEntity.addComponent(PlayCanvasEntityComponentName.Render, {
    meshInstances: [new MeshInstance(sharedMeshes.topFaceMesh, materials.undersideFaceMaterial)],
  });
  root.addChild(topFaceEntity);

  return { root, materials };
}
