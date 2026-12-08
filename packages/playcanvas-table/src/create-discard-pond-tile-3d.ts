import { type AppBase, Entity, Mesh, MeshInstance, PlaneGeometry, Vec2 } from 'playcanvas';
import {
  createHandTileBackMaterial,
  createHandTileTopCreamMaterial,
} from './hand-tile-materials.js';
import { createRoundedPrismMesh } from './create-rounded-prism-mesh.js';
import {
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_THICKNESS,
  DISCARD_TILE_WORLD_WIDTH,
} from './table-world-layout.js';

const DISCARD_TILE_CORNER_RADIUS_FRACTION = 0.14;
const DISCARD_TILE_TOP_FACE_LIFT = 0.001;
const DISCARD_TILE_CORNER_SEGMENT_COUNT = 6;
/** Sits inside the rounded side wall so the face texture meets the caramel edge cleanly. */
const DISCARD_TILE_TOP_FACE_INSET_SCALE = 0.96;

export type DiscardPondTile3DBuild = {
  readonly root: Entity;
  readonly topFaceEntity: Entity;
};

export function createDiscardPondTile3D(
  application: AppBase,
  bodyMesh: Mesh,
  topFaceMesh: Mesh,
): DiscardPondTile3DBuild {
  const root = new Entity('discard-tile-3d');

  const bodyEntity = new Entity('body');
  bodyEntity.addComponent('render', {
    meshInstances: [new MeshInstance(bodyMesh, createHandTileBackMaterial())],
  });
  root.addChild(bodyEntity);

  const topFaceEntity = new Entity('top-face');
  topFaceEntity.setLocalPosition(0, DISCARD_TILE_WORLD_THICKNESS + DISCARD_TILE_TOP_FACE_LIFT, 0);
  topFaceEntity.addComponent('render', {
    meshInstances: [new MeshInstance(topFaceMesh, createHandTileTopCreamMaterial())],
  });
  root.addChild(topFaceEntity);

  return { root, topFaceEntity };
}

export function createSharedDiscardPondTileMeshes(application: AppBase): {
  readonly bodyMesh: Mesh;
  readonly topFaceMesh: Mesh;
} {
  const device = application.graphicsDevice;
  const bodyMesh = createRoundedPrismMesh(
    device,
    DISCARD_TILE_WORLD_WIDTH,
    DISCARD_TILE_WORLD_DEPTH,
    DISCARD_TILE_WORLD_THICKNESS,
    DISCARD_TILE_CORNER_RADIUS_FRACTION,
    DISCARD_TILE_CORNER_SEGMENT_COUNT,
  );
  const topFaceHalfWidth = DISCARD_TILE_WORLD_WIDTH * 0.5 * DISCARD_TILE_TOP_FACE_INSET_SCALE;
  const topFaceHalfDepth = DISCARD_TILE_WORLD_DEPTH * 0.5 * DISCARD_TILE_TOP_FACE_INSET_SCALE;
  const topFaceMesh = Mesh.fromGeometry(
    device,
    new PlaneGeometry({
      halfExtents: new Vec2(topFaceHalfWidth, topFaceHalfDepth),
      widthSegments: 1,
      lengthSegments: 1,
    }),
  );
  return { bodyMesh, topFaceMesh };
}
