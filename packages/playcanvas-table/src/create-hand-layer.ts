import {
  type AppBase,
  BoxGeometry,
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
  Vec2,
  Vec3,
  Vec4,
} from 'playcanvas';
import {
  AMOS_HAND_TILE_HOVER_LIFT_UNITS,
  AMOS_TILE_FACE_HEIGHT_UNITS,
  AMOS_TILE_FACE_WIDTH_UNITS,
  AMOS_TILE_THICKNESS_UNITS,
  HAND_ROW_TILE_CENTER_Y,
} from './amos-tile-product-dimensions.js';
import { getHandRowCenterPositions, getHandRowSpan } from './hand-row-layout.js';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import type { TableHandTile } from './table-view-model.js';

/**
 * Bottom band overlapping the 3D table (Soul-style). Table camera still draws underneath.
 * Normalized rect: x, y, width, height.
 */
export const HAND_CAMERA_VIEWPORT_RECT = new Vec4(0, 0, 1, 0.4);

const HAND_CAMERA_PROJECTION_OFFSET_Y = -0.22;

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

  const handCameraEntity = new Entity('hand-camera');
  handCameraEntity.addComponent('camera', {
    projection: PROJECTION_ORTHOGRAPHIC,
    orthoHeight: AMOS_TILE_FACE_HEIGHT_UNITS * 0.62 + AMOS_HAND_TILE_HOVER_LIFT_UNITS,
    nearClip: 0.1,
    farClip: 40,
    clearColorBuffer: false,
    clearDepthBuffer: true,
    priority: 1,
    rect: HAND_CAMERA_VIEWPORT_RECT,
  });
  const handCameraComponent = handCameraEntity.camera;
  if (handCameraComponent !== undefined) {
    handCameraComponent.layers = [handLayer.id];
    handCameraComponent.projectionOffset = new Vec2(0, HAND_CAMERA_PROJECTION_OFFSET_Y);
  }
  handCameraEntity.setPosition(0, HAND_ROW_TILE_CENTER_Y, 10);
  handCameraEntity.lookAt(0, HAND_ROW_TILE_CENTER_Y, 0);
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
  handTiles: readonly TableHandTile[],
): void {
  if (handTiles.length < 1) {
    return;
  }
  const handCameraComponent = handCameraEntity.camera;
  if (handCameraComponent === undefined) {
    return;
  }
  const rowSpan = getHandRowSpan(handTiles);
  const totalRowWidth = rowSpan + AMOS_TILE_FACE_WIDTH_UNITS;
  const viewportElement = application.graphicsDevice.canvas as HTMLCanvasElement | undefined;
  const canvasWidth = Math.max(1, viewportElement?.clientWidth ?? 1);
  const canvasHeight = Math.max(1, viewportElement?.clientHeight ?? 1);
  const viewportWidth = canvasWidth * HAND_CAMERA_VIEWPORT_RECT.z;
  const viewportHeight = canvasHeight * HAND_CAMERA_VIEWPORT_RECT.w;
  const viewportAspect = viewportWidth / viewportHeight;
  const halfRowWidth = totalRowWidth * 0.5;
  const orthoHeightForRowWidth = halfRowWidth / viewportAspect;
  const orthoHeightForTileHeight =
    AMOS_TILE_FACE_HEIGHT_UNITS * 0.56 + AMOS_HAND_TILE_HOVER_LIFT_UNITS;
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

function createColoredUnlitMaterial(color: Color): StandardMaterial {
  const material = new StandardMaterial();
  applyUnlitMaterial(material);
  material.diffuse = color;
  material.emissive = color;
  material.update();
  return material;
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
    material.diffuse = new Color(0.58, 0.6, 0.64);
    material.emissive = new Color(0.58, 0.6, 0.64);
  }
  material.update();
  return material;
}

function attachTileFace(
  application: AppBase,
  tileEntity: Entity,
  handTile: TableHandTile,
  handLayerId: number,
  faceTexture: Texture,
): void {
  const labelMesh = Mesh.fromGeometry(application.graphicsDevice, new PlaneGeometry());
  const labelMaterial = createHandTileFaceMaterial(faceTexture, handTile.isDiscardable);
  const labelInstance = new MeshInstance(labelMesh, labelMaterial);
  const labelEntity = new Entity('tile-face');
  labelEntity.addComponent('render', {
    meshInstances: [labelInstance],
    layers: [handLayerId],
  });
  const faceInset = 0.004;
  labelEntity.setLocalPosition(0, 0, 0.5 + faceInset);
  labelEntity.setLocalEulerAngles(90, 0, 0);
  labelEntity.setLocalScale(0.94, 0.96, 1);
  tileEntity.addChild(labelEntity);
}

export async function rebuildOrthographicHandTilesAsync(
  application: AppBase,
  root: Entity,
  handTiles: readonly TableHandTile[],
  handLayerId: number,
  tileTextureCache: PaifuTileTextureCache,
): Promise<HandTileEntityRecord[]> {
  root.children.forEach((child) => child.destroy());
  if (handTiles.length === 0) {
    return [];
  }
  const faceTextures = await Promise.all(
    handTiles.map((handTile) =>
      tileTextureCache.ensureLoaded(handTile.tileId, handTile.displayLabel),
    ),
  );
  const records: HandTileEntityRecord[] = [];
  const centerPositionsX = getHandRowCenterPositions(handTiles);
  const bodyCream = new Color(0.93, 0.9, 0.84);
  const bodyGray = new Color(0.62, 0.64, 0.68);
  const backRed = new Color(0.55, 0.12, 0.14);

  handTiles.forEach((handTile, index) => {
    const faceTexture = faceTextures[index];
    if (faceTexture === undefined) {
      return;
    }
    const tileBodyColor = handTile.isDiscardable ? bodyCream : bodyGray;
    const tileMesh = Mesh.fromGeometry(application.graphicsDevice, new BoxGeometry());
    const tileMaterial = createColoredUnlitMaterial(tileBodyColor);
    const bodyInstance = new MeshInstance(tileMesh, tileMaterial);
    const tileEntity = new Entity(`hand-tile-${handTile.tileId}-${index}`);
    tileEntity.addComponent('render', {
      meshInstances: [bodyInstance],
      layers: [handLayerId],
    });
    tileEntity.setLocalScale(
      AMOS_TILE_FACE_WIDTH_UNITS,
      AMOS_TILE_FACE_HEIGHT_UNITS,
      AMOS_TILE_THICKNESS_UNITS,
    );
    attachTileFace(application, tileEntity, handTile, handLayerId, faceTexture);

    const backMesh = Mesh.fromGeometry(application.graphicsDevice, new PlaneGeometry());
    const backMaterial = createColoredUnlitMaterial(backRed);
    const backInstance = new MeshInstance(backMesh, backMaterial);
    const backEntity = new Entity('tile-back');
    backEntity.addComponent('render', {
      meshInstances: [backInstance],
      layers: [handLayerId],
    });
    backEntity.setLocalPosition(0, 0, -0.5 - 0.002);
    backEntity.setLocalEulerAngles(-90, 0, 0);
    backEntity.setLocalScale(0.94, 0.96, 1);
    tileEntity.addChild(backEntity);

    const positionX = centerPositionsX[index] ?? 0;
    const basePosition = new Vec3(positionX, HAND_ROW_TILE_CENTER_Y, index * 0.001);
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
