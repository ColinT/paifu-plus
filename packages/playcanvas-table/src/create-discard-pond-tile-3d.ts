import {
  type AppBase,
  BoxGeometry,
  Entity,
  Mesh,
  MeshInstance,
  PlaneGeometry,
  Vec2,
  Vec3,
} from 'playcanvas';
import {
  createHandTileBackMaterial,
  createHandTileTopCreamMaterial,
} from './hand-tile-materials.js';
import { HAND_TILE_FACE_WIDTH_INSET_SCALE } from './tile-dimensions.js';
import {
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_THICKNESS,
  DISCARD_TILE_WORLD_WIDTH,
} from './table-world-layout.js';

/** Face art inset on the top cream pad (matches hand row face width inset). */
const DISCARD_TILE_FACE_INSET_SCALE = HAND_TILE_FACE_WIDTH_INSET_SCALE;

/** Avoid z-fighting with the solid body top without opening a visible gap. */
const DISCARD_TILE_TOP_FACE_LIFT = 0.0002;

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
  const halfThickness = DISCARD_TILE_WORLD_THICKNESS * 0.5;
  bodyEntity.setLocalPosition(0, halfThickness, 0);
  bodyEntity.addComponent('render', {
    meshInstances: [new MeshInstance(bodyMesh, createHandTileBackMaterial())],
  });
  root.addChild(bodyEntity);

  const topFaceStack = new Entity('top-face');
  topFaceStack.setLocalPosition(0, DISCARD_TILE_WORLD_THICKNESS, 0);
  root.addChild(topFaceStack);

  const creamBorderEntity = new Entity('top-face-cream');
  creamBorderEntity.setLocalPosition(0, DISCARD_TILE_TOP_FACE_LIFT, 0);
  creamBorderEntity.addComponent('render', {
    meshInstances: [new MeshInstance(topFaceMesh, createHandTileTopCreamMaterial())],
  });
  topFaceStack.addChild(creamBorderEntity);

  const topFaceEntity = new Entity('top-face-texture');
  topFaceEntity.setLocalScale(DISCARD_TILE_FACE_INSET_SCALE, 1, DISCARD_TILE_FACE_INSET_SCALE);
  topFaceEntity.setLocalPosition(0, DISCARD_TILE_TOP_FACE_LIFT * 2, 0);
  topFaceEntity.addComponent('render', {
    meshInstances: [new MeshInstance(topFaceMesh, createHandTileTopCreamMaterial())],
  });
  topFaceStack.addChild(topFaceEntity);

  return { root, topFaceEntity };
}

export function createSharedDiscardPondTileMeshes(application: AppBase): {
  readonly bodyMesh: Mesh;
  readonly topFaceMesh: Mesh;
} {
  const device = application.graphicsDevice;
  const halfWidth = DISCARD_TILE_WORLD_WIDTH * 0.5;
  const halfDepth = DISCARD_TILE_WORLD_DEPTH * 0.5;
  const halfThickness = DISCARD_TILE_WORLD_THICKNESS * 0.5;
  const bodyMesh = Mesh.fromGeometry(
    device,
    new BoxGeometry({
      halfExtents: new Vec3(halfWidth, halfThickness, halfDepth),
    }),
  );
  const topFaceHalfWidth = halfWidth;
  const topFaceHalfDepth = halfDepth;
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
