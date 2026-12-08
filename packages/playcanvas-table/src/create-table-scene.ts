import {
  type AppBase,
  Application,
  BoxGeometry,
  Color,
  CylinderGeometry,
  Entity,
  FILLMODE_NONE,
  LAYERID_DEPTH,
  LAYERID_SKYBOX,
  LAYERID_UI,
  LAYERID_WORLD,
  Mesh,
  MeshInstance,
  RESOLUTION_AUTO,
  StandardMaterial,
  TouchDevice,
  Mouse,
  Vec3,
  ElementInput,
} from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
import {
  createHandScreenUi,
  type HandLayoutDebugSlot,
  type HandScreenSlotRecord,
} from './create-hand-screen-ui.js';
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
    elementInput: new ElementInput(canvas, { useMouse: true, useTouch: true, useXr: false }),
    graphicsDeviceOptions: { antialias: true, alpha: false, preserveDrawingBuffer: false },
  });
  app.setCanvasFillMode(FILLMODE_NONE);
  app.setCanvasResolution(RESOLUTION_AUTO);
  app.start();

  configureSceneAppearance(app);
  const tableCamera = createCamera(app);
  configureTableCameraLayers(tableCamera);
  createTableSurface(app);
  const seatRoot = new Entity('seat-markers');
  app.root.addChild(seatRoot);

  const tileTextureCache = createPaifuTileTextureCache(
    app.graphicsDevice,
    options.tileAssetBaseUrl ?? '/tiles',
  );
  let slotRecords: HandScreenSlotRecord[] = [];
  let handRebuildGeneration = 0;
  let hoveredHandTileIndex: number | undefined;
  let freezeTileLift = false;

  const handScreenUi = createHandScreenUi(app, tileTextureCache, {
    onDiscardHandTileIndex: (handTileIndex) => {
      const record = slotRecords[handTileIndex];
      if (record === undefined || !record.isDiscardable) {
        return;
      }
      options.onDiscardTile?.(record.tileId);
    },
    onHoverHandTileIndex: (handTileIndex) => {
      if (handTileIndex === hoveredHandTileIndex) {
        return;
      }
      hoveredHandTileIndex = handTileIndex;
      handScreenUi.updateHover(slotRecords, hoveredHandTileIndex, freezeTileLift);
    },
  });

  const resizeCanvasToElement = (): void => {
    const width = Math.max(1, Math.floor(canvas.clientWidth));
    const height = Math.max(1, Math.floor(canvas.clientHeight));
    app.resizeCanvas(width, height);
  };
  resizeCanvasToElement();
  const resizeObserver = new ResizeObserver(() => {
    resizeCanvasToElement();
  });
  resizeObserver.observe(canvas);

  const syncViewModel = (viewModel: TableViewModel): void => {
    updateSeatMarkers(app, seatRoot, viewModel);
    const rebuildGeneration = handRebuildGeneration + 1;
    handRebuildGeneration = rebuildGeneration;
    void handScreenUi.rebuildHandRowAsync(viewModel.handTiles).then((nextSlotRecords) => {
      if (rebuildGeneration !== handRebuildGeneration) {
        return;
      }
      slotRecords = nextSlotRecords;
      handScreenUi.updateHover(slotRecords, hoveredHandTileIndex, freezeTileLift);
    });
  };

  return {
    setViewModel: syncViewModel,
    getHandLayoutDebug: () => handScreenUi.getHandLayoutDebug(slotRecords, hoveredHandTileIndex),
    setHandDebugOptions: (debugOptions) => {
      if (debugOptions.freezeTileLift !== undefined) {
        freezeTileLift = debugOptions.freezeTileLift;
        handScreenUi.updateHover(slotRecords, hoveredHandTileIndex, freezeTileLift);
      }
      if (debugOptions.magentaHandClear === true || debugOptions.magentaStripBackdrop === true) {
        handScreenUi.setStripMagentaDebug(true);
      } else if (
        debugOptions.magentaHandClear === false ||
        debugOptions.magentaStripBackdrop === false
      ) {
        handScreenUi.setStripMagentaDebug(false);
      }
    },
    destroy: () => {
      resizeObserver.disconnect();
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

function configureTableCameraLayers(tableCamera: Entity): void {
  const tableCameraComponent = tableCamera.camera;
  if (tableCameraComponent === undefined) {
    return;
  }
  tableCameraComponent.layers = [LAYERID_WORLD, LAYERID_DEPTH, LAYERID_SKYBOX, LAYERID_UI];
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
