import { type AppBase, Entity, Mesh, MeshInstance, PlaneGeometry, type Texture } from 'playcanvas';
import {
  AMOS_TILE_FACE_HEIGHT_UNITS,
  AMOS_TILE_THICKNESS_UNITS,
  HAND_TILE_FACE_WIDTH_UNITS,
} from './amos-tile-product-dimensions.js';
import {
  createHandTileBackMaterial,
  createHandTileFaceMaterial,
  createHandTileTopCreamMaterial,
} from './hand-tile-materials.js';

export type HandTile3DBuildResult = {
  readonly tileEntity: Entity;
  readonly meshInstances: readonly MeshInstance[];
};

/** Standing AMOS tile: SVG front, caramel back/sides, cream + caramel top. */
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
  const halfWidth = faceWidth * 0.5;
  const halfHeight = faceHeight * 0.5;
  const halfDepth = thickness * 0.5;

  const backMaterial = createHandTileBackMaterial();
  const topCreamMaterial = createHandTileTopCreamMaterial();
  const faceMaterial = createHandTileFaceMaterial(faceTexture, isDiscardable);

  const meshInstances: MeshInstance[] = [];
  const tileEntity = new Entity(displayName);

  const addPlane = (
    planeName: string,
    position: [number, number, number],
    euler: [number, number, number],
    scale: [number, number, number],
    material: import('playcanvas').StandardMaterial,
  ): void => {
    const planeMesh = Mesh.fromGeometry(application.graphicsDevice, new PlaneGeometry());
    const instance = new MeshInstance(planeMesh, material);
    meshInstances.push(instance);
    const planeEntity = new Entity(planeName);
    planeEntity.addComponent('render', {
      meshInstances: [instance],
      layers: [handLayerId],
    });
    planeEntity.setLocalPosition(position[0], position[1], position[2]);
    planeEntity.setLocalEulerAngles(euler[0], euler[1], euler[2]);
    planeEntity.setLocalScale(scale[0], scale[1], scale[2]);
    tileEntity.addChild(planeEntity);
  };

  addPlane('face', [0, 0, halfDepth], [-90, 0, 0], [faceWidth, faceHeight, 1], faceMaterial);
  addPlane('back', [0, 0, -halfDepth], [-90, 180, 0], [faceWidth, faceHeight, 1], backMaterial);
  addPlane(
    'side-left',
    [-halfWidth, 0, 0],
    [-90, -90, 0],
    [thickness, faceHeight, 1],
    backMaterial,
  );
  addPlane('side-right', [halfWidth, 0, 0], [-90, 90, 0], [thickness, faceHeight, 1], backMaterial);

  const topCreamDepth = thickness * 0.72;
  const topCaramelDepth = thickness * 0.28;
  addPlane(
    'top-cream',
    [0, halfHeight, halfDepth - topCreamDepth * 0.5],
    [0, 0, 0],
    [faceWidth, topCreamDepth, 1],
    topCreamMaterial,
  );
  addPlane(
    'top-caramel',
    [0, halfHeight, -halfDepth + topCaramelDepth * 0.5],
    [0, 0, 0],
    [faceWidth, topCaramelDepth, 1],
    backMaterial,
  );

  return { tileEntity, meshInstances };
}
