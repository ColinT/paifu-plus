import {
  type AppBase,
  Color,
  Entity,
  Layer,
  LAYERID_DEPTH,
  LAYERID_SKYBOX,
  LAYERID_WORLD,
  Mesh,
  MeshInstance,
  PlaneGeometry,
  PROJECTION_ORTHOGRAPHIC,
  SORTMODE_MANUAL,
  Vec2,
  Vec3,
  Vec4,
} from 'playcanvas';
import {
  AMOS_TILE_FACE_HEIGHT_UNITS,
  AMOS_TILE_THICKNESS_UNITS,
  HAND_CAMERA_VIEWPORT_HEIGHT_FRACTION,
  HAND_CAMERA_VIEWPORT_WIDTH_FRACTION,
  HAND_CAMERA_VIEWPORT_X_FRACTION,
  HAND_ROW_WORLD_ORIGIN_Y,
  HAND_SLOT_PITCH_UNITS,
  HAND_TILE_CENTER_LOCAL_Y,
  HAND_TILE_HOVER_LIFT_LOCAL,
  HAND_TILE_FACE_WIDTH_UNITS,
} from './amos-tile-product-dimensions.js';
import { createHandTile3DEntity } from './create-hand-tile-3d.js';
import { getHandRowCenterPositions, getHandRowSpan } from './hand-row-layout.js';
import { createHandStripBackdropMaterial } from './hand-tile-materials.js';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import type { TableHandTile } from './table-view-model.js';

/**
 * Bottom-centered Soul-style strip. Normalized rect: x, y, width, height.
 */
export const HAND_CAMERA_VIEWPORT_RECT = new Vec4(0, 0, 1, HAND_CAMERA_VIEWPORT_HEIGHT_FRACTION);

const HAND_CAMERA_PROJECTION_OFFSET_Y = -0.18;

/** Matches table felt; hand pass clears viewport to this each frame (avoids hover stale pixels). */
export const HAND_VIEWPORT_CLEAR_COLOR = new Color(0.16, 0.55, 0.34);

const HAND_STRIP_BACKDROP_PADDING_X = HAND_SLOT_PITCH_UNITS * 0.35;
const HAND_STRIP_BACKDROP_PADDING_Y =
  AMOS_TILE_FACE_HEIGHT_UNITS * 0.12 + HAND_TILE_HOVER_LIFT_LOCAL;

export type HandLayerSetup = {
  readonly layerId: number;
  readonly camera: Entity;
  readonly backdropEntity: Entity;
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
  handLayer.opaqueSortMode = SORTMODE_MANUAL;

  const handCameraEntity = new Entity('hand-camera');
  handCameraEntity.addComponent('camera', {
    projection: PROJECTION_ORTHOGRAPHIC,
    orthoHeight: AMOS_TILE_FACE_HEIGHT_UNITS * 0.62 + HAND_TILE_HOVER_LIFT_LOCAL,
    nearClip: 0.1,
    farClip: 40,
    clearColor: HAND_VIEWPORT_CLEAR_COLOR.clone(),
    clearColorBuffer: true,
    clearDepthBuffer: true,
    priority: 1,
    rect: HAND_CAMERA_VIEWPORT_RECT,
  });
  const handCameraComponent = handCameraEntity.camera;
  if (handCameraComponent !== undefined) {
    handCameraComponent.layers = [handLayer.id];
    handCameraComponent.projectionOffset = new Vec2(0, HAND_CAMERA_PROJECTION_OFFSET_Y);
  }
  const rowCenterWorldY = HAND_ROW_WORLD_ORIGIN_Y + HAND_TILE_CENTER_LOCAL_Y;
  handCameraEntity.setPosition(0, rowCenterWorldY, 10);
  handCameraEntity.lookAt(0, rowCenterWorldY, 0);
  application.root.addChild(handCameraEntity);

  const backdropMesh = Mesh.fromGeometry(application.graphicsDevice, new PlaneGeometry());
  const backdropMaterial = createHandStripBackdropMaterial(HAND_VIEWPORT_CLEAR_COLOR.clone());
  const backdropMeshInstance = new MeshInstance(backdropMesh, backdropMaterial);
  backdropMeshInstance.drawOrder = 0;
  const backdropEntity = new Entity('hand-strip-backdrop');
  backdropEntity.addComponent('render', {
    meshInstances: [backdropMeshInstance],
    layers: [handLayer.id],
  });
  backdropEntity.setLocalEulerAngles(-90, 0, 0);
  backdropEntity.setPosition(0, rowCenterWorldY * 0.35, -0.2);
  application.root.addChild(backdropEntity);

  return { layerId: handLayer.id, camera: handCameraEntity, backdropEntity };
}

export function configureTableCameraLayers(tableCamera: Entity): void {
  const tableCameraComponent = tableCamera.camera;
  if (tableCameraComponent === undefined) {
    return;
  }
  tableCameraComponent.layers = [LAYERID_WORLD, LAYERID_DEPTH, LAYERID_SKYBOX];
}

/** Table pass skips the bottom hand ortho strip so it cannot paint under lifted tiles. */
export function configureTableCameraViewport(tableCamera: Entity): void {
  const tableCameraComponent = tableCamera.camera;
  if (tableCameraComponent === undefined) {
    return;
  }
  tableCameraComponent.rect = new Vec4(
    0,
    HAND_CAMERA_VIEWPORT_HEIGHT_FRACTION,
    1,
    1 - HAND_CAMERA_VIEWPORT_HEIGHT_FRACTION,
  );
}

export function updateHandCameraFraming(
  application: AppBase,
  handCameraEntity: Entity,
  backdropEntity: Entity,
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
  const totalRowWidth = rowSpan + HAND_SLOT_PITCH_UNITS;
  const viewportElement = application.graphicsDevice.canvas as HTMLCanvasElement | undefined;
  const canvasWidth = Math.max(1, viewportElement?.clientWidth ?? 1);
  const canvasHeight = Math.max(1, viewportElement?.clientHeight ?? 1);
  const viewportWidth = canvasWidth * HAND_CAMERA_VIEWPORT_RECT.z;
  const viewportHeight = canvasHeight * HAND_CAMERA_VIEWPORT_RECT.w;
  const viewportAspect = viewportWidth / viewportHeight;
  const halfRowWidth = totalRowWidth * 0.5;
  const orthoHeightForRowWidth = halfRowWidth / viewportAspect;
  const orthoHeightForTileHeight =
    AMOS_TILE_FACE_HEIGHT_UNITS * 0.58 +
    HAND_TILE_HOVER_LIFT_LOCAL +
    AMOS_TILE_FACE_HEIGHT_UNITS * 0.08;
  handCameraComponent.orthoHeight = Math.max(orthoHeightForTileHeight, orthoHeightForRowWidth);

  const stripHeight =
    AMOS_TILE_FACE_HEIGHT_UNITS +
    HAND_STRIP_BACKDROP_PADDING_Y +
    AMOS_TILE_FACE_HEIGHT_UNITS * 0.06;
  backdropEntity.setLocalScale(totalRowWidth + HAND_STRIP_BACKDROP_PADDING_X * 2, stripHeight, 1);
  backdropEntity.setPosition(0, stripHeight * 0.32, -0.2);
}

export type HandSlotEntityRecord = {
  readonly slotEntity: Entity;
  readonly tileEntity: Entity;
  readonly meshInstances: readonly MeshInstance[];
  readonly handTileIndex: number;
  readonly tileId: TableHandTile['tileId'];
  readonly displayLabel: string;
  readonly isDiscardable: boolean;
  readonly slotPosition: Vec3;
  readonly tileRestLocalY: number;
};

export async function rebuildHandSlotRowAsync(
  application: AppBase,
  root: Entity,
  handTiles: readonly TableHandTile[],
  handLayerId: number,
  tileTextureCache: PaifuTileTextureCache,
): Promise<HandSlotEntityRecord[]> {
  root.children.forEach((child) => child.destroy());
  if (handTiles.length === 0) {
    return [];
  }
  const faceTextures = await Promise.all(
    handTiles.map((handTile) =>
      tileTextureCache.ensureLoaded(handTile.tileId, handTile.displayLabel),
    ),
  );
  const records: HandSlotEntityRecord[] = [];
  const slotCenterPositionsX = getHandRowCenterPositions(handTiles);

  handTiles.forEach((handTile, index) => {
    const faceTexture = faceTextures[index];
    if (faceTexture === undefined) {
      return;
    }
    const positionX = slotCenterPositionsX[index] ?? 0;
    const slotZ = index * 0.001;
    const slotPosition = new Vec3(positionX, 0, slotZ);

    const slotEntity = new Entity(`hand-slot-${index}`);
    root.addChild(slotEntity);
    slotEntity.setLocalPosition(slotPosition);

    const slotPadMesh = Mesh.fromGeometry(application.graphicsDevice, new PlaneGeometry());
    const slotPadMaterial = createHandStripBackdropMaterial(HAND_VIEWPORT_CLEAR_COLOR.clone());
    const slotPadMeshInstance = new MeshInstance(slotPadMesh, slotPadMaterial);
    slotPadMeshInstance.drawOrder = index * 10;
    const slotPadEntity = new Entity('hand-slot-pad');
    slotPadEntity.addComponent('render', {
      meshInstances: [slotPadMeshInstance],
      layers: [handLayerId],
    });
    slotPadEntity.setLocalEulerAngles(-90, 0, 0);
    slotPadEntity.setLocalPosition(0, HAND_TILE_CENTER_LOCAL_Y, 0.03);
    slotPadEntity.setLocalScale(
      HAND_SLOT_PITCH_UNITS,
      AMOS_TILE_FACE_HEIGHT_UNITS + HAND_TILE_HOVER_LIFT_LOCAL * 0.15,
      1,
    );
    slotEntity.addChild(slotPadEntity);

    const { tileEntity, meshInstances } = createHandTile3DEntity(
      application,
      handLayerId,
      `hand-tile-${handTile.tileId}-${index}`,
      faceTexture,
      handTile.isDiscardable,
    );
    const tileRestLocalY = HAND_TILE_CENTER_LOCAL_Y;
    tileEntity.setLocalPosition(0, tileRestLocalY, 0);
    meshInstances.forEach((meshInstance, meshIndex) => {
      meshInstance.drawOrder = index * 10 + meshIndex + 1;
    });
    slotEntity.addChild(tileEntity);

    records.push({
      slotEntity,
      tileEntity,
      meshInstances,
      handTileIndex: index,
      tileId: handTile.tileId,
      displayLabel: handTile.displayLabel,
      isDiscardable: handTile.isDiscardable,
      slotPosition,
      tileRestLocalY,
    });
  });
  return records;
}

/** @deprecated Use {@link rebuildHandSlotRowAsync}. */
export async function rebuildOrthographicHandTilesAsync(
  application: AppBase,
  root: Entity,
  handTiles: readonly TableHandTile[],
  handLayerId: number,
  tileTextureCache: PaifuTileTextureCache,
): Promise<HandSlotEntityRecord[]> {
  return rebuildHandSlotRowAsync(application, root, handTiles, handLayerId, tileTextureCache);
}

/** @deprecated Use {@link HandSlotEntityRecord}. */
export type HandTileEntityRecord = HandSlotEntityRecord;

export function setHandStripBackdropMagentaTest(backdropEntity: Entity, enabled: boolean): void {
  const render = backdropEntity.render;
  const meshInstance = render?.meshInstances[0];
  const material = meshInstance?.material;
  if (material === undefined || material === null || !('emissive' in material)) {
    return;
  }
  const standardMaterial = material as import('playcanvas').StandardMaterial;
  if (enabled) {
    standardMaterial.diffuse = new Color(1, 0, 1);
    standardMaterial.emissive = new Color(1, 0, 1);
  } else {
    const restoreColor = HAND_VIEWPORT_CLEAR_COLOR.clone();
    standardMaterial.diffuse = restoreColor;
    standardMaterial.emissive = restoreColor;
  }
  standardMaterial.update();
}

export function setHandCameraMagentaClearTest(handCameraEntity: Entity, enabled: boolean): void {
  const handCameraComponent = handCameraEntity.camera;
  if (handCameraComponent === undefined) {
    return;
  }
  handCameraComponent.clearColorBuffer = true;
  handCameraComponent.clearColor = enabled ? new Color(1, 0, 1) : HAND_VIEWPORT_CLEAR_COLOR.clone();
}

export type HandLayoutDebugSlot = {
  readonly handTileIndex: number;
  readonly slotWorldPosition: { readonly x: number; readonly y: number; readonly z: number };
  readonly tileLocalPosition: { readonly x: number; readonly y: number; readonly z: number };
  readonly tileWorldPosition: { readonly x: number; readonly y: number; readonly z: number };
  readonly tileChildCount: number;
  readonly isDiscardable: boolean;
};

export function getHandLayoutDebugFromRecords(
  slotRecords: readonly HandSlotEntityRecord[],
  hoveredHandTileIndex: number | undefined,
): {
  readonly hoveredHandTileIndex: number | undefined;
  readonly slots: readonly HandLayoutDebugSlot[];
} {
  const slots = slotRecords.map((record) => {
    const slotWorld = record.slotEntity.getPosition();
    const tileLocal = record.tileEntity.getLocalPosition();
    const tileWorld = record.tileEntity.getPosition();
    return {
      handTileIndex: record.handTileIndex,
      slotWorldPosition: { x: slotWorld.x, y: slotWorld.y, z: slotWorld.z },
      tileLocalPosition: { x: tileLocal.x, y: tileLocal.y, z: tileLocal.z },
      tileWorldPosition: { x: tileWorld.x, y: tileWorld.y, z: tileWorld.z },
      tileChildCount: record.tileEntity.children.length,
      isDiscardable: record.isDiscardable,
    };
  });
  return { hoveredHandTileIndex, slots };
}

export function getHandSlotPickHalfExtents(record: HandSlotEntityRecord): {
  readonly x: number;
  readonly y: number;
  readonly z: number;
} {
  return {
    x: HAND_SLOT_PITCH_UNITS * 0.5,
    y: AMOS_TILE_FACE_HEIGHT_UNITS * 0.5 + HAND_TILE_HOVER_LIFT_LOCAL,
    z: AMOS_TILE_THICKNESS_UNITS * 0.6,
  };
}
