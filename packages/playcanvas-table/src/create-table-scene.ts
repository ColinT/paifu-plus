import {
  type AppBase,
  type MouseEvent,
  Application,
  BoxGeometry,
  Color,
  CylinderGeometry,
  Entity,
  FILLMODE_NONE,
  Mesh,
  MeshInstance,
  MOUSEBUTTON_LEFT,
  Mouse,
  RESOLUTION_AUTO,
  StandardMaterial,
  TouchDevice,
  Vec3,
} from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
import {
  HAND_ROW_WORLD_ORIGIN_Y,
  HAND_TILE_HOVER_LIFT_LOCAL,
} from './amos-tile-product-dimensions.js';
import { attachHandViewportGpuClear } from './attach-hand-viewport-gpu-clear.js';
import {
  configureTableCameraLayers,
  configureTableCameraViewport,
  createHandLayer,
  getHandLayoutDebugFromRecords,
  getHandSlotPickHalfExtents,
  rebuildHandSlotRowAsync,
  setHandCameraMagentaClearTest,
  setHandStripBackdropMagentaTest,
  updateHandCameraFraming,
  type HandLayoutDebugSlot,
  type HandSlotEntityRecord,
} from './create-hand-layer.js';
import { createPaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import type { TableHandTile, TableViewModel } from './table-view-model.js';

export type TableSceneOptions = {
  readonly canvas: HTMLCanvasElement;
  /** HTTP base URL for paifu-plus tile SVGs (no trailing slash). */
  readonly tileAssetBaseUrl?: string;
  readonly onDiscardTile?: (tileId: TileId) => void;
};

export type TableSceneHandDebugOptions = {
  readonly magentaHandClear?: boolean;
  readonly magentaStripBackdrop?: boolean;
  readonly freezeTileLift?: boolean;
};

export type TableSceneHandLayoutDebug = {
  readonly hoveredHandTileIndex: number | undefined;
  readonly slots: readonly HandLayoutDebugSlot[];
};

export type TableSceneHandle = {
  readonly setViewModel: (viewModel: TableViewModel) => void;
  readonly getHandLayoutDebug: () => TableSceneHandLayoutDebug;
  readonly setHandDebugOptions: (options: TableSceneHandDebugOptions) => void;
  readonly destroy: () => void;
};

export function createTableScene(options: TableSceneOptions): TableSceneHandle {
  const canvas = options.canvas;
  const app = new Application(canvas, {
    mouse: new Mouse(canvas),
    touch: new TouchDevice(canvas),
    graphicsDeviceOptions: { antialias: true, alpha: false, preserveDrawingBuffer: false },
  });
  app.setCanvasFillMode(FILLMODE_NONE);
  app.setCanvasResolution(RESOLUTION_AUTO);
  app.start();

  configureSceneAppearance(app);
  const tableCamera = createCamera(app);
  const handLayerSetup = createHandLayer(app);
  const detachHandViewportGpuClear = attachHandViewportGpuClear(app, handLayerSetup.camera);
  configureTableCameraLayers(tableCamera);
  configureTableCameraViewport(tableCamera);
  createTableSurface(app);
  const seatRoot = new Entity('seat-markers');
  const handRoot = new Entity('hand-slots');
  handRoot.setPosition(0, HAND_ROW_WORLD_ORIGIN_Y, 0);
  app.root.addChild(seatRoot);
  app.root.addChild(handRoot);

  const tileTextureCache = createPaifuTileTextureCache(
    app.graphicsDevice,
    options.tileAssetBaseUrl ?? '/tiles',
  );
  let slotRecords: HandSlotEntityRecord[] = [];
  let lastHandTiles: readonly TableHandTile[] = [];
  let handRebuildGeneration = 0;
  let hoveredHandTileIndex: number | undefined;
  let freezeTileLift = false;

  const resizeCanvasToElement = (): void => {
    const width = Math.max(1, Math.floor(canvas.clientWidth));
    const height = Math.max(1, Math.floor(canvas.clientHeight));
    app.resizeCanvas(width, height);
  };
  resizeCanvasToElement();
  const resizeObserver = new ResizeObserver(() => {
    resizeCanvasToElement();
    updateHandCameraFraming(
      app,
      handLayerSetup.camera,
      handLayerSetup.backdropEntity,
      lastHandTiles,
    );
  });
  resizeObserver.observe(canvas);

  const pickHandTileIndexAtPointer = (pointerX: number, pointerY: number): number | undefined =>
    pickDiscardableHandSlotIndexFromPointer(handLayerSetup.camera, slotRecords, pointerX, pointerY);

  const unsubscribeTilePicking = attachTilePicking(
    app,
    pickHandTileIndexAtPointer,
    (pointerX, pointerY) => {
      const nextHoveredIndex = pickHandTileIndexAtPointer(pointerX, pointerY);
      if (nextHoveredIndex === hoveredHandTileIndex) {
        return;
      }
      hoveredHandTileIndex = nextHoveredIndex;
      updateHandTileHoverLift(slotRecords, hoveredHandTileIndex, freezeTileLift);
    },
    (handTileIndex) => {
      const record = slotRecords[handTileIndex];
      if (record === undefined || !record.isDiscardable) {
        return;
      }
      options.onDiscardTile?.(record.tileId);
    },
  );

  const syncViewModel = (viewModel: TableViewModel): void => {
    updateSeatMarkers(app, seatRoot, viewModel);
    hoveredHandTileIndex = undefined;
    lastHandTiles = viewModel.handTiles;
    const rebuildGeneration = handRebuildGeneration + 1;
    handRebuildGeneration = rebuildGeneration;
    void rebuildHandSlotRowAsync(
      app,
      handRoot,
      viewModel.handTiles,
      handLayerSetup.layerId,
      tileTextureCache,
    ).then((nextSlotRecords) => {
      if (rebuildGeneration !== handRebuildGeneration) {
        return;
      }
      slotRecords = nextSlotRecords;
      updateHandCameraFraming(
        app,
        handLayerSetup.camera,
        handLayerSetup.backdropEntity,
        lastHandTiles,
      );
      updateHandTileHoverLift(slotRecords, hoveredHandTileIndex, freezeTileLift);
    });
  };

  return {
    setViewModel: syncViewModel,
    getHandLayoutDebug: () => getHandLayoutDebugFromRecords(slotRecords, hoveredHandTileIndex),
    setHandDebugOptions: (debugOptions) => {
      if (debugOptions.freezeTileLift !== undefined) {
        freezeTileLift = debugOptions.freezeTileLift;
        updateHandTileHoverLift(slotRecords, hoveredHandTileIndex, freezeTileLift);
      }
      if (debugOptions.magentaHandClear !== undefined) {
        setHandCameraMagentaClearTest(handLayerSetup.camera, debugOptions.magentaHandClear);
      }
      if (debugOptions.magentaStripBackdrop !== undefined) {
        setHandStripBackdropMagentaTest(
          handLayerSetup.backdropEntity,
          debugOptions.magentaStripBackdrop,
        );
      }
    },
    destroy: () => {
      detachHandViewportGpuClear();
      resizeObserver.disconnect();
      unsubscribeTilePicking();
      tileTextureCache.destroy();
      app.destroy();
    },
  };
}

function configureSceneAppearance(app: AppBase): void {
  app.scene.ambientLight = new Color(0.45, 0.48, 0.52);
  app.scene.exposure = 1.35;
}

function applyUnlitMaterial(material: StandardMaterial): void {
  material.useLighting = false;
  material.useTonemap = false;
  material.useFog = false;
  material.useSkybox = false;
  material.emissiveIntensity = 1;
}

function createColoredMaterial(color: Color): StandardMaterial {
  const material = new StandardMaterial();
  applyUnlitMaterial(material);
  material.diffuse = color;
  material.emissive = color;
  material.update();
  return material;
}

function createMeshEntity(
  app: AppBase,
  name: string,
  mesh: Mesh,
  material: StandardMaterial,
): Entity {
  const meshInstance = new MeshInstance(mesh, material);
  const entity = new Entity(name);
  entity.addComponent('render', { meshInstances: [meshInstance] });
  return entity;
}

function createCamera(app: AppBase): Entity {
  const camera = new Entity('camera');
  camera.addComponent('camera', {
    clearColor: new Color(0.2, 0.22, 0.26),
    fov: 45,
    nearClip: 0.1,
    farClip: 100,
  });
  camera.setPosition(0, 7.8, 6.2);
  camera.lookAt(0, 0, 0);
  app.root.addChild(camera);
  return camera;
}

function createTableSurface(app: AppBase): Entity {
  const feltGreen = new Color(0.16, 0.55, 0.34);
  const mesh = Mesh.fromGeometry(app.graphicsDevice, new BoxGeometry());
  const table = createMeshEntity(app, 'table', mesh, createColoredMaterial(feltGreen));
  table.setLocalScale(6, 0.15, 6);
  app.root.addChild(table);
  return table;
}

function updateSeatMarkers(application: AppBase, root: Entity, viewModel: TableViewModel): void {
  root.children.forEach((child) => child.destroy());
  const compassOffsets = [
    new Vec3(0, 0.2, -2.4),
    new Vec3(2.4, 0.2, 0),
    new Vec3(0, 0.2, 2.4),
    new Vec3(-2.4, 0.2, 0),
  ];
  viewModel.seats.forEach((seat, index) => {
    let markerColor: Color;
    if (!seat.isOccupied) {
      markerColor = new Color(0.32, 0.34, 0.38);
    } else if (seat.originalSeat === viewModel.selfOriginalSeat) {
      markerColor = new Color(0.92, 0.76, 0.28);
    } else {
      markerColor = new Color(0.42, 0.55, 0.88);
    }
    const cylinderMesh = Mesh.fromGeometry(application.graphicsDevice, new CylinderGeometry());
    const marker = createMeshEntity(
      application,
      `seat-${seat.originalSeat}`,
      cylinderMesh,
      createColoredMaterial(markerColor),
    );
    marker.setLocalScale(0.6, 0.08, 0.6);
    marker.setPosition(compassOffsets[index] ?? new Vec3(0, 0.2, 0));
    root.addChild(marker);
  });
}

function updateHandTileHoverLift(
  slotRecords: readonly HandSlotEntityRecord[],
  hoveredHandTileIndex: number | undefined,
  freezeTileLift: boolean,
): void {
  for (const record of slotRecords) {
    const isHovered = record.isDiscardable && record.handTileIndex === hoveredHandTileIndex;
    const lift = freezeTileLift || !isHovered ? 0 : HAND_TILE_HOVER_LIFT_LOCAL;
    const liftDepth = isHovered ? 0.06 : 0;
    record.tileEntity.setLocalPosition(0, record.tileRestLocalY + lift, liftDepth);
    const drawBase = record.handTileIndex * 10;
    record.meshInstances.forEach((meshInstance, meshIndex) => {
      meshInstance.drawOrder = isHovered ? 1000 + meshIndex : drawBase + meshIndex + 1;
    });
  }
}

function pickDiscardableHandSlotIndexFromPointer(
  cameraEntity: Entity,
  slotRecords: readonly HandSlotEntityRecord[],
  pointerX: number,
  pointerY: number,
): number | undefined {
  const cameraComponent = cameraEntity.camera;
  if (!cameraComponent) {
    return undefined;
  }
  const rayOrigin = cameraComponent.screenToWorld(pointerX, pointerY, cameraComponent.nearClip);
  const rayFarWorld = cameraComponent.screenToWorld(pointerX, pointerY, cameraComponent.farClip);
  const rayDirection = rayFarWorld.clone().sub(rayOrigin).normalize();
  let closestDistance = Number.POSITIVE_INFINITY;
  let pickedHandTileIndex: number | undefined;
  for (const record of slotRecords) {
    if (!record.isDiscardable) {
      continue;
    }
    const tileWorld = record.tileEntity.getPosition();
    const pickHalfExtents = getHandSlotPickHalfExtents(record);
    const boxCenter = new Vec3(tileWorld.x, tileWorld.y, tileWorld.z);
    const intersectionDistance = intersectRayAxisAlignedBoundingBox(
      rayOrigin,
      rayDirection,
      boxCenter,
      new Vec3(pickHalfExtents.x, pickHalfExtents.y, pickHalfExtents.z),
    );
    if (intersectionDistance !== null && intersectionDistance < closestDistance) {
      closestDistance = intersectionDistance;
      pickedHandTileIndex = record.handTileIndex;
    }
  }
  return pickedHandTileIndex;
}

function attachTilePicking(
  app: AppBase,
  pickHandTileIndexAtPointer: (pointerX: number, pointerY: number) => number | undefined,
  onPointerMove: (pointerX: number, pointerY: number) => void,
  onHandTileIndexClicked: (handTileIndex: number) => void,
): () => void {
  const mouse = app.mouse;
  if (!mouse) {
    return () => undefined;
  }
  const mouseMoveHandle = mouse.on('mousemove', (event: MouseEvent) => {
    onPointerMove(event.x, event.y);
  });
  const mouseDownHandle = mouse.on('mousedown', (event: MouseEvent) => {
    if (event.button !== MOUSEBUTTON_LEFT) {
      return;
    }
    const pickedHandTileIndex = pickHandTileIndexAtPointer(event.x, event.y);
    if (pickedHandTileIndex !== undefined) {
      onHandTileIndexClicked(pickedHandTileIndex);
    }
  });
  return () => {
    mouseMoveHandle.off();
    mouseDownHandle.off();
  };
}

function intersectRayAxisAlignedBoundingBox(
  rayOrigin: Vec3,
  rayDirection: Vec3,
  boxCenter: Vec3,
  boxHalfExtents: Vec3,
): number | null {
  const minimumX = boxCenter.x - boxHalfExtents.x;
  const maximumX = boxCenter.x + boxHalfExtents.x;
  const minimumY = boxCenter.y - boxHalfExtents.y;
  const maximumY = boxCenter.y + boxHalfExtents.y;
  const minimumZ = boxCenter.z - boxHalfExtents.z;
  const maximumZ = boxCenter.z + boxHalfExtents.z;

  let entryDistance = 0;
  let exitDistance = Number.POSITIVE_INFINITY;

  const axes: Array<{
    readonly originComponent: number;
    readonly directionComponent: number;
    readonly minimum: number;
    readonly maximum: number;
  }> = [
    {
      originComponent: rayOrigin.x,
      directionComponent: rayDirection.x,
      minimum: minimumX,
      maximum: maximumX,
    },
    {
      originComponent: rayOrigin.y,
      directionComponent: rayDirection.y,
      minimum: minimumY,
      maximum: maximumY,
    },
    {
      originComponent: rayOrigin.z,
      directionComponent: rayDirection.z,
      minimum: minimumZ,
      maximum: maximumZ,
    },
  ];

  for (const axis of axes) {
    if (Math.abs(axis.directionComponent) < 1e-6) {
      if (axis.originComponent < axis.minimum || axis.originComponent > axis.maximum) {
        return null;
      }
      continue;
    }
    const reciprocalDirectionComponent = 1 / axis.directionComponent;
    let slabNear = (axis.minimum - axis.originComponent) * reciprocalDirectionComponent;
    let slabFar = (axis.maximum - axis.originComponent) * reciprocalDirectionComponent;
    if (slabNear > slabFar) {
      const previousNear = slabNear;
      slabNear = slabFar;
      slabFar = previousNear;
    }
    entryDistance = Math.max(entryDistance, slabNear);
    exitDistance = Math.min(exitDistance, slabFar);
    if (entryDistance > exitDistance) {
      return null;
    }
  }
  if (entryDistance < 0) {
    return exitDistance >= 0 ? 0 : null;
  }
  return entryDistance;
}
