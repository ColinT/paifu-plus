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
import { BehaviorSubject, combineLatest, from, map, startWith, type Subscription } from 'rxjs';
import { createHandScreenUi } from './create-hand-screen-ui.js';
import { createTableCompassSeatAnchors } from './create-table-compass-seats.js';
import { createTableCompassDisplay } from './create-table-compass-display.js';
import { createSharedDiscardPondTileMeshes } from './create-discard-pond-tile-3d.js';
import { createTableDiscardPonds } from './create-table-discard-ponds.js';
import {
  createLatestDiscardIndicatorDebugPanel,
  type LatestDiscardIndicatorDebugState,
} from './create-latest-discard-indicator-debug-panel.js';
import { createOpenMeldAlignmentDebugPanel } from './create-open-meld-alignment-debug-panel.js';
import { createTableSeatHands } from './create-table-seat-hands.js';
import { createTableSeatOpenMelds } from './create-table-seat-open-melds.js';
import {
  getLatestDiscardIndicatorAnchor,
  setLatestDiscardIndicatorAnchor,
  type LatestDiscardIndicatorAnchor,
} from './latest-discard-tracking.js';
import { createTableWall } from './create-table-wall.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import {
  createHandTileSolidColorMaterial,
  getTableLightingTuningValues,
} from './hand-tile-materials.js';
import { createPaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import {
  setTableLightingToPlayCanvasScene,
  createDefaultTableLightingTuning,
} from './table-lighting-tuning.js';
import {
  setTableCameraFramingForCompassSeatIndex,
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
  setTableLightingToPlayCanvasScene(app, lightingTuning);

  const tableCamera = createCamera(app, lightingTuning);
  let selfCompassSeatIndex = 0;
  setTableCameraFramingForCompassSeatIndex(tableCamera, selfCompassSeatIndex);
  configureTableCameraLayers(tableCamera);
  createTableSurface(app);
  const compassRoot = new Entity('compass-seats');
  app.root.addChild(compassRoot);
  const compassSeats = createTableCompassSeatAnchors(compassRoot);
  const compassHudRoot = new Entity('compass-hud');
  app.root.addChild(compassHudRoot);
  const compassDisplay = createTableCompassDisplay(app, compassHudRoot);

  const tileTextureCache = createPaifuTileTextureCache(
    app.graphicsDevice,
    options.tileAssetBaseUrl ?? '/tiles',
  );
  // Preload every hand sprite and flat face up front. `setViewModel` defers setting any view
  // model on the scene until this resolves, so hand UI, discard ponds, and open melds can assume
  // `getLoadedHandSprite`/`getLoadedTileFace` are always already populated — no in-place texture
  // patching once a tile is on the table.
  const texturesReady$ = from(
    Promise.all(
      Object.values(TileId).flatMap((tileId) => {
        const displayLabel = getTileDisplayLabel(tileId);
        return [
          tileTextureCache.ensureHandSpriteLoaded(tileId, displayLabel),
          tileTextureCache.ensureLoaded(tileId, displayLabel),
        ];
      }),
    ),
  ).pipe(
    map(() => true),
    startWith(false),
  );
  const latestViewModel$ = new BehaviorSubject<TableViewModel | null>(null);
  const viewModelSubscription: Subscription = combineLatest([
    texturesReady$,
    latestViewModel$,
  ]).subscribe(([texturesReady, viewModel]) => {
    if (texturesReady && viewModel !== null) {
      setSceneForViewModel(viewModel);
    }
  });

  let hoveredHandTileIndex: number | undefined;

  const sharedDiscardMeshes = createSharedDiscardPondTileMeshes(app);
  const discardPonds = createTableDiscardPonds(
    app,
    tileTextureCache,
    compassSeats.getSeatAnchor,
    sharedDiscardMeshes,
  );
  const tableWall = createTableWall(sharedDiscardMeshes, compassSeats.getSeatAnchor);
  const seatHands = createTableSeatHands(
    tileTextureCache,
    compassSeats.getSeatAnchor,
    sharedDiscardMeshes,
  );
  const seatOpenMelds = createTableSeatOpenMelds(
    tileTextureCache,
    compassSeats.getSeatAnchor,
    sharedDiscardMeshes,
  );
  let latestDiscardIndicatorAnchor: LatestDiscardIndicatorAnchor | null = null;
  function getLatestDiscardIndicatorDebugState(): LatestDiscardIndicatorDebugState {
    return {
      latestDiscardAnchor: latestDiscardIndicatorAnchor,
      poolSlotCount: discardPonds.getDebugState().poolSlotCount,
    };
  }
  const latestDiscardIndicatorDebugPanel = createLatestDiscardIndicatorDebugPanel(
    app,
    canvas,
    discardPonds.latestDiscardIndicator,
    getLatestDiscardIndicatorDebugState,
  );
  let lastRenderedViewModel: TableViewModel | null = null;
  function reapplyOpenMeldAlignment(): void {
    if (lastRenderedViewModel === null) {
      return;
    }
    seatOpenMelds.setAllSeatsOpenMelds(
      lastRenderedViewModel.seats,
      lastRenderedViewModel.rulesetId,
    );
    latestDiscardIndicatorAnchor = getLatestDiscardIndicatorAnchor(
      lastRenderedViewModel.seats,
      lastRenderedViewModel.latestDiscardOrCall,
    );
    setLatestDiscardIndicatorAnchor(
      discardPonds.latestDiscardIndicator,
      latestDiscardIndicatorAnchor,
      discardPonds.getDiscardPoolSlotEntity,
      seatOpenMelds.getOpenMeldPoolSlotEntity,
    );
  }
  const openMeldAlignmentDebugPanel = createOpenMeldAlignmentDebugPanel(
    canvas,
    reapplyOpenMeldAlignment,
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

  function setTableCameraView(): void {
    setTableCameraFramingForCompassSeatIndex(
      tableCamera,
      selfCompassSeatIndex,
      getTableCameraTuningValues(),
    );
  }

  function setSceneForViewModel(viewModel: TableViewModel): void {
    lastRenderedViewModel = viewModel;
    selfCompassSeatIndex = getCompassSeatIndexForOriginalSeat(viewModel.selfOriginalSeat);
    setTableCameraView();
    compassDisplay.update(viewModel);
    discardPonds.setSeatDiscards(viewModel.seats);
    tableWall.setWallBreak(
      viewModel.wallBreak.brokenCompassSeatIndex,
      viewModel.wallBreak.stackIndexFromPlayerRight,
    );
    tableWall.setWallRemaining(viewModel.compassCenter.wallRemaining);
    seatHands.setSeatHands(viewModel.seats, viewModel.rulesetId);
    seatOpenMelds.setAllSeatsOpenMelds(viewModel.seats, viewModel.rulesetId);
    // Resolved after both pools update above, since the anchor may point at either one.
    latestDiscardIndicatorAnchor = getLatestDiscardIndicatorAnchor(
      viewModel.seats,
      viewModel.latestDiscardOrCall,
    );
    setLatestDiscardIndicatorAnchor(
      discardPonds.latestDiscardIndicator,
      latestDiscardIndicatorAnchor,
      discardPonds.getDiscardPoolSlotEntity,
      seatOpenMelds.getOpenMeldPoolSlotEntity,
    );
    const handSlotPoolSize = Math.max(viewModel.normalHandSize, viewModel.handTiles.length);
    handScreenUi.ensureHandSlotPoolCapacity(handSlotPoolSize);
    handScreenUi.setHandTiles(viewModel.handTiles, viewModel.normalHandSize);
    handScreenUi.updateHover(hoveredHandTileIndex);
  }

  /** Defers setting `viewModel` on the scene until every tile texture has finished preloading. */
  function syncViewModel(viewModel: TableViewModel): void {
    latestViewModel$.next(viewModel);
  }

  return {
    setViewModel: syncViewModel,
    destroy: () => {
      viewModelSubscription.unsubscribe();
      resizeObserver.disconnect();
      latestDiscardIndicatorDebugPanel.destroy();
      openMeldAlignmentDebugPanel.destroy();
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
