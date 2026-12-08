import { type AppBase, Entity, Mesh, MeshInstance, PlaneGeometry, type Texture } from 'playcanvas';
import {
  AMOS_TILE_FACE_HEIGHT_UNITS,
  HAND_TILE_FACE_WIDTH_UNITS,
} from './amos-tile-product-dimensions.js';
import { createHandTileFaceMaterial } from './hand-tile-materials.js';

export type HandTile3DBuildResult = {
  readonly tileEntity: Entity;
  readonly meshInstances: readonly MeshInstance[];
};

/** Single face plane; same orientation as the first orthographic hand pass (-90° X). */
export function createHandTile3DEntity(
  application: AppBase,
  handLayerId: number,
  displayName: string,
  faceTexture: Texture,
  isDiscardable: boolean,
): HandTile3DBuildResult {
  const faceWidth = HAND_TILE_FACE_WIDTH_UNITS;
  const faceHeight = AMOS_TILE_FACE_HEIGHT_UNITS;
  const faceMaterial = createHandTileFaceMaterial(faceTexture, isDiscardable);
  const faceMesh = Mesh.fromGeometry(application.graphicsDevice, new PlaneGeometry());
  const faceInstance = new MeshInstance(faceMesh, faceMaterial);

  const tileEntity = new Entity(displayName);
  tileEntity.addComponent('render', {
    meshInstances: [faceInstance],
    layers: [handLayerId],
  });
  tileEntity.setLocalEulerAngles(-90, 0, 0);
  tileEntity.setLocalScale(faceWidth, faceHeight, 1);

  return { tileEntity, meshInstances: [faceInstance] };
}
