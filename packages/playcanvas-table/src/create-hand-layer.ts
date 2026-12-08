import {
  type AppBase,
  Color,
  CULLFACE_NONE,
  Entity,
  Layer,
  LAYERID_DEPTH,
  LAYERID_SKYBOX,
  LAYERID_WORLD,
  Mesh,
  MeshInstance,
  PlaneGeometry,
  PROJECTION_ORTHOGRAPHIC,
  StandardMaterial,
  Texture,
  Vec3,
  Vec4,
} from 'playcanvas';
import {
  AMOS_HAND_TILE_HOVER_LIFT_UNITS,
  AMOS_HAND_TILE_SPACING_UNITS,
  AMOS_TILE_FACE_HEIGHT_UNITS,
  AMOS_TILE_FACE_WIDTH_UNITS,
} from './amos-tile-product-dimensions.js';
import { createTileLabelTexture } from './create-tile-label-texture.js';
import type { TableHandTile } from './table-view-model.js';

/** Normalized viewport rect (bottom strip): x, y, width, height. */
export const HAND_CAMERA_VIEWPORT_RECT = new Vec4(0, 0, 1, 0.3);

export type HandLayerSetup = {
  readonly layerId: number;
  readonly camera: Entity;
};

export function createHandLayer(application: AppBase): HandLayerSetup {
  const handLayer = new Layer({ name: 'PlayerHand' });
  const worldLayer = application.scene.layers.getLayerById(LAYERID_WORLD);
  if (worldLayer !== null) {
    const worldOpaqueIndex = application.scene.layers.getOpaqueIndex(worldLayer);
    application.scene.layers.insert(handLayer, worldOpaqueIndex + 1);
  } else {
    application.scene.layers.push(handLayer);
  }

  const tileCenterY = AMOS_TILE_FACE_HEIGHT_UNITS * 0.5;
  const handCameraEntity = new Entity('hand-camera');
  handCameraEntity.addComponent('camera', {
    projection: PROJECTION_ORTHOGRAPHIC,
    orthoHeight: AMOS_TILE_FACE_HEIGHT_UNITS * 0.58 + AMOS_HAND_TILE_HOVER_LIFT_UNITS,
    nearClip: 0.1,
    farClip: 40,
    clearColorBuffer: false,
    clearDepthBuffer: true,
    priority: 1,
    rect: HAND_CAMERA_VIEWPORT_RECT,
  });
  handCameraEntity.setPosition(0, tileCenterY, 8);
  handCameraEntity.lookAt(0, tileCenterY, 0);
  const handCameraComponent = handCameraEntity.camera;
  if (handCameraComponent !== undefined) {
    handCameraComponent.layers = [handLayer.id];
  }
  application.root.addChild(handCameraEntity);

  return { layerId: handLayer.id, camera: handCameraEntity };
}

export function configureTableCameraLayers(tableCamera: Entity): void {
  const tableCameraComponent = tableCamera.camera;
  if (tableCameraComponent === undefined) {
    return;
  }
  tableCameraComponent.layers = [LAYERID_WORLD, LAYERID_DEPTH, LAYERID_SKYBOX];
}

export function updateHandCameraFraming(
  application: AppBase,
  handCameraEntity: Entity,
  handTileCount: number,
): void {
  if (handTileCount < 1) {
    return;
  }
  const handCameraComponent = handCameraEntity.camera;
  if (handCameraComponent === undefined) {
    return;
  }
  const totalRowWidth =
    (handTileCount - 1) * AMOS_HAND_TILE_SPACING_UNITS + AMOS_TILE_FACE_WIDTH_UNITS;
  const viewportElement = application.graphicsDevice.canvas as HTMLCanvasElement | undefined;
  const canvasWidth = Math.max(1, viewportElement?.clientWidth ?? 1);
  const canvasHeight = Math.max(1, viewportElement?.clientHeight ?? 1);
  const viewportWidth = canvasWidth * HAND_CAMERA_VIEWPORT_RECT.z;
  const viewportHeight = canvasHeight * HAND_CAMERA_VIEWPORT_RECT.w;
  const viewportAspect = viewportWidth / viewportHeight;
  const halfRowWidth = totalRowWidth * 0.5;
  const orthoHeightForRowWidth = halfRowWidth / viewportAspect;
  const orthoHeightForTileHeight =
    AMOS_TILE_FACE_HEIGHT_UNITS * 0.52 + AMOS_HAND_TILE_HOVER_LIFT_UNITS;
  handCameraComponent.orthoHeight = Math.max(orthoHeightForTileHeight, orthoHeightForRowWidth);
}

export type HandTileEntityRecord = {
  readonly entity: Entity;
  readonly handTileIndex: number;
  readonly tileId: TableHandTile['tileId'];
  readonly displayLabel: string;
  readonly isDiscardable: boolean;
  readonly basePosition: Vec3;
};

function applyUnlitMaterial(material: StandardMaterial): void {
  material.useLighting = false;
  material.useTonemap = false;
  material.useFog = false;
  material.useSkybox = false;
  material.emissiveIntensity = 1;
  material.cull = CULLFACE_NONE;
}

function createHandTileFaceMaterial(
  labelTexture: Texture,
  isDiscardable: boolean,
): StandardMaterial {
  const material = new StandardMaterial();
  applyUnlitMaterial(material);
  material.diffuseMap = labelTexture;
  material.emissiveMap = labelTexture;
  if (isDiscardable) {
    material.diffuse = new Color(1, 1, 1);
    material.emissive = new Color(1, 1, 1);
  } else {
    material.diffuse = new Color(0.62, 0.64, 0.68);
    material.emissive = new Color(0.62, 0.64, 0.68);
  }
  material.update();
  return material;
}

export function rebuildOrthographicHandTiles(
  application: AppBase,
  root: Entity,
  handTiles: readonly TableHandTile[],
  handLayerId: number,
  labelTextures: Texture[],
): HandTileEntityRecord[] {
  root.children.forEach((child) => child.destroy());
  const records: HandTileEntityRecord[] = [];
  const spacing = AMOS_HAND_TILE_SPACING_UNITS;
  const startX = (-(handTiles.length - 1) * spacing) / 2;
  const tileCenterY = AMOS_TILE_FACE_HEIGHT_UNITS * 0.5;

  handTiles.forEach((handTile, index) => {
    const labelTexture = createTileLabelTexture(application.graphicsDevice, handTile.displayLabel);
    labelTextures.push(labelTexture);

    const tileMaterial = createHandTileFaceMaterial(labelTexture, handTile.isDiscardable);
    const tileMesh = Mesh.fromGeometry(application.graphicsDevice, new PlaneGeometry());
    const meshInstance = new MeshInstance(tileMesh, tileMaterial);
    const tileEntity = new Entity(`hand-tile-${handTile.tileId}-${index}`);
    tileEntity.addComponent('render', {
      meshInstances: [meshInstance],
      layers: [handLayerId],
    });
    tileEntity.setLocalEulerAngles(-90, 0, 0);
    tileEntity.setLocalScale(AMOS_TILE_FACE_WIDTH_UNITS, AMOS_TILE_FACE_HEIGHT_UNITS, 1);
    const basePosition = new Vec3(startX + index * spacing, tileCenterY, index * 0.002);
    tileEntity.setPosition(basePosition);
    root.addChild(tileEntity);
    records.push({
      entity: tileEntity,
      handTileIndex: index,
      tileId: handTile.tileId,
      displayLabel: handTile.displayLabel,
      isDiscardable: handTile.isDiscardable,
      basePosition,
    });
  });
  return records;
}
