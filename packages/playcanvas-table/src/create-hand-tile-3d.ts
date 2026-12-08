import {
  type AppBase,
  BoxGeometry,
  Entity,
  Mesh,
  MeshInstance,
  PlaneGeometry,
  type Texture,
} from 'playcanvas';
import {
  AMOS_TILE_FACE_HEIGHT_UNITS,
  AMOS_TILE_THICKNESS_UNITS,
  HAND_TILE_FACE_WIDTH_UNITS,
} from './amos-tile-product-dimensions.js';
import {
  createHandTileBackMaterial,
  createHandTileFaceMaterial,
  createHandTileSolidColorMaterial,
  createHandTileTopCreamMaterial,
  HAND_TILE_FACE_DISABLED_TINT,
} from './hand-tile-materials.js';

export type HandTile3DBuildResult = {
  readonly tileEntity: Entity;
  readonly meshInstances: readonly MeshInstance[];
};

/** AMOS box + face plane (90° X) — same layout as the pre-slot SVG hand tiles. */
export function createHandTile3DEntity(
  application: AppBase,
  handLayerId: number,
  displayName: string,
  faceTexture: Texture,
  isDiscardable: boolean,
): HandTile3DBuildResult {
  const faceWidth = HAND_TILE_FACE_WIDTH_UNITS;
  const faceHeight = AMOS_TILE_FACE_HEIGHT_UNITS;
  const thickness = AMOS_TILE_THICKNESS_UNITS;
  const faceInset = 0.004;

  const bodyMaterial = isDiscardable
    ? createHandTileTopCreamMaterial()
    : createHandTileSolidColorMaterial(HAND_TILE_FACE_DISABLED_TINT);
  const bodyMesh = Mesh.fromGeometry(application.graphicsDevice, new BoxGeometry());
  const bodyInstance = new MeshInstance(bodyMesh, bodyMaterial);

  const faceMaterial = createHandTileFaceMaterial(faceTexture, isDiscardable);
  const faceMesh = Mesh.fromGeometry(application.graphicsDevice, new PlaneGeometry());
  const faceInstance = new MeshInstance(faceMesh, faceMaterial);

  const backMaterial = createHandTileBackMaterial();
  const backMesh = Mesh.fromGeometry(application.graphicsDevice, new PlaneGeometry());
  const backInstance = new MeshInstance(backMesh, backMaterial);

  const tileEntity = new Entity(displayName);
  tileEntity.addComponent('render', {
    meshInstances: [bodyInstance],
    layers: [handLayerId],
  });
  tileEntity.setLocalScale(faceWidth, faceHeight, thickness);

  const faceEntity = new Entity('tile-face');
  faceEntity.addComponent('render', {
    meshInstances: [faceInstance],
    layers: [handLayerId],
  });
  faceEntity.setLocalPosition(0, 0, 0.5 + faceInset);
  faceEntity.setLocalEulerAngles(90, 0, 0);
  faceEntity.setLocalScale(-0.94, 0.96, 1);
  tileEntity.addChild(faceEntity);

  const backEntity = new Entity('tile-back');
  backEntity.addComponent('render', {
    meshInstances: [backInstance],
    layers: [handLayerId],
  });
  backEntity.setLocalPosition(0, 0, -0.5 - 0.002);
  backEntity.setLocalEulerAngles(-90, 0, 0);
  backEntity.setLocalScale(0.94, 0.96, 1);
  tileEntity.addChild(backEntity);

  return { tileEntity, meshInstances: [bodyInstance, faceInstance, backInstance] };
}
