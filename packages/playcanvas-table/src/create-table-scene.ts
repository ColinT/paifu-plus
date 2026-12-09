import {
  type AppBase,
  Application,
  BoxGeometry,
  Color,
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
  ElementInput,
} from 'playcanvas';
import { getTileDisplayLabel, TileId } from '@paifu/game-protocol';
import { createHandScreenUi } from './create-hand-screen-ui.js';
import { createTableCompassSeatAnchors } from './create-table-compass-seats.js';
import { createTableCompassDisplay } from './create-table-compass-display.js';
import { createSharedDiscardPondTileMeshes } from './create-discard-pond-tile-3d.js';
import { createTableDiscardPonds } from './create-table-discard-ponds.js';
import { createTableSeatHands } from './create-table-seat-hands.js';
import { createTableWall } from './create-table-wall.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import {
  createHandTileSolidColorMaterial,
  getTableLightingTuningValues,
} from './hand-tile-materials.js';
import { createPaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import {
  applyTableLightingToPlayCanvasScene,
  createDefaultTableLightingTuning,
} from './table-lighting-tuning.js';
import {
  applyTableCameraFramingForCompassSeatIndex,
  getCompassSeatIndexForOriginalSeat,
} from './table-camera-framing.js';
import { getTableCameraTuningValues, TableCameraTuningKey } from './table-camera-tuning.js';
import { TABLE_WORLD_EXTENT } from './table-world-layout.js';
import type { TableViewModel } from './table-view-model.js';

export type TableSceneOptions = {
  readonly canvas: HTMLCanvasElement;
  /** HTTP base URL for paifu-plus tile SVGs (no trailing slash). */
  readonly tileAssetBaseUrl?: string;
  readonly onDiscardTile?: (tileId: TileId) => void;
};

export type TableSceneHandle = {
  readonly setViewModel: (viewModel: TableViewModel) => void;
  readonly refreshSeatHandTransforms: () => void;
  readonly refreshHandTileMaterials: () => void;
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

  const lightingTuning = createDefaultTableLightingTuning();
  applyTableLightingToPlayCanvasScene(app, lightingTuning);

  const tableCamera = createCamera(app, lightingTuning);
  let selfCompassSeatIndex = 0;
  applyTableCameraFramingForCompassSeatIndex(tableCamera, selfCompassSeatIndex);
  configureTableCameraLayers(tableCamera);
  createTableSurface(app);
  const compassRoot = new Entity('compass-seats');
  app.root.addChild(compassRoot);
  const compassSeats = createTableCompassSeatAnchors(app, compassRoot);
  const compassHudRoot = new Entity('compass-hud');
  app.root.addChild(compassHudRoot);
  const compassDisplay = createTableCompassDisplay(app, compassHudRoot);

  const tileTextureCache = createPaifuTileTextureCache(
    app.graphicsDevice,
    options.tileAssetBaseUrl ?? '/tiles',
  );
  // Prewarm hand sprites and flat faces so hand UI and discard ponds rarely wait on texture loads.
  for (const tileId of Object.values(TileId)) {
    const displayLabel = getTileDisplayLabel(tileId);
    void tileTextureCache.ensureHandSpriteLoaded(tileId, displayLabel);
    void tileTextureCache.ensureLoaded(tileId, displayLabel);
  }

  let hoveredHandTileIndex: number | undefined;
  let lastViewModel: TableViewModel | null = null;

  const sharedDiscardMeshes = createSharedDiscardPondTileMeshes(app);
  const discardPonds = createTableDiscardPonds(
    app,
    tileTextureCache,
    compassSeats.getSeatAnchor,
    sharedDiscardMeshes,
  );
  const tableWall = createTableWall(app, sharedDiscardMeshes, compassSeats.getSeatAnchor);
  const seatHands = createTableSeatHands(
    app,
    tileTextureCache,
    compassSeats.getSeatAnchor,
    sharedDiscardMeshes,
  );

  const handScreenUi = createHandScreenUi(app, tileTextureCache, {
    onDiscardTileId: (tileId) => {
      options.onDiscardTile?.(tileId);
    },
    onHoverHandTileIndex: (handTileIndex) => {
      if (handTileIndex === hoveredHandTileIndex) {
        return;
      }
      hoveredHandTileIndex = handTileIndex;
      handScreenUi.updateHover(hoveredHandTileIndex);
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

  function applyTableCameraView(): void {
    applyTableCameraFramingForCompassSeatIndex(
      tableCamera,
      selfCompassSeatIndex,
      getTableCameraTuningValues(),
    );
  }

  const refreshSeatHandTransforms = (): void => {
    if (lastViewModel === null) {
      return;
    }
    seatHands.refreshSeatHandTransforms(
      lastViewModel.seats,
      selfCompassSeatIndex,
      lastViewModel.normalHandSize,
    );
  };

  const refreshHandTileMaterials = (): void => {
    if (lastViewModel === null) {
      return;
    }
    discardPonds.setDiscardPondFaceMaterials();
    tableWall.setWallTileMaterials();
    seatHands.setSeatHands(lastViewModel.seats, selfCompassSeatIndex, lastViewModel.normalHandSize);
    seatHands.setSeatHandMaterials();
  };

  const syncViewModel = (viewModel: TableViewModel): void => {
    lastViewModel = viewModel;
    selfCompassSeatIndex = getCompassSeatIndexForOriginalSeat(viewModel.selfOriginalSeat);
    applyTableCameraView();
    compassDisplay.update(viewModel);
    discardPonds.setSeatDiscards(viewModel.seats);
    discardPonds.setDiscardPondFaceMaterials();
    tableWall.setWallBreak(
      viewModel.wallBreak.brokenCompassSeatIndex,
      viewModel.wallBreak.stackIndexFromPlayerRight,
    );
    tableWall.setWallRemaining(viewModel.compassCenter.wallRemaining);
    tableWall.setWallTileMaterials();
    seatHands.setSeatHands(viewModel.seats, selfCompassSeatIndex, viewModel.normalHandSize);
    seatHands.setSeatHandMaterials();
    const handSlotPoolSize = Math.max(viewModel.normalHandSize, viewModel.handTiles.length);
    handScreenUi.ensureHandSlotPoolCapacity(handSlotPoolSize);
    handScreenUi.setHandTiles(viewModel.handTiles);
    handScreenUi.updateHover(hoveredHandTileIndex);
  };

  return {
    setViewModel: syncViewModel,
    refreshSeatHandTransforms,
    refreshHandTileMaterials,
    destroy: () => {
      resizeObserver.disconnect();
      tileTextureCache.destroy();
      app.destroy();
    },
  };
}

function createMeshEntity(
  app: AppBase,
  name: string,
  mesh: Mesh,
  material: StandardMaterial,
): Entity {
  const meshInstance = new MeshInstance(mesh, material);
  const entity = new Entity(name);
  entity.addComponent(PlayCanvasEntityComponentName.Render, { meshInstances: [meshInstance] });
  return entity;
}

function createCamera(
  app: AppBase,
  tuning: ReturnType<typeof createDefaultTableLightingTuning>,
): Entity {
  const camera = new Entity('camera');
  camera.addComponent(PlayCanvasEntityComponentName.Camera, {
    clearColor: new Color(tuning.cameraClearRed, tuning.cameraClearGreen, tuning.cameraClearBlue),
    fov: getTableCameraTuningValues()[TableCameraTuningKey.FieldOfViewDegrees],
    nearClip: 0.1,
    farClip: 100,
  });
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

function createTableSurface(app: AppBase): {
  readonly entity: Entity;
  readonly material: StandardMaterial;
} {
  const tuning = getTableLightingTuningValues();
  const feltGreen = new Color(tuning.tableFeltRed, tuning.tableFeltGreen, tuning.tableFeltBlue);
  const material = createHandTileSolidColorMaterial(feltGreen);
  const mesh = Mesh.fromGeometry(app.graphicsDevice, new BoxGeometry());
  const table = createMeshEntity(app, 'table', mesh, material);
  table.setLocalScale(TABLE_WORLD_EXTENT, 0.15, TABLE_WORLD_EXTENT);
  app.root.addChild(table);
  return { entity: table, material };
}
