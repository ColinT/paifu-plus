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
  Vec3,
  ElementInput,
} from 'playcanvas';
import { getTileDisplayLabel, TileId } from '@paifu/game-protocol';
import { drawDiscardDemoRuleset } from '@paifu/rulesets';
import { bindMatchRedFiveTileIdsFromRulesetAndCatalog } from './match-red-five-tile-ids.js';
import { createHandScreenUi } from './create-hand-screen-ui.js';
import { createTableCompassSeatAnchors } from './create-table-compass-seats.js';
import { createTableCompassDisplay } from './create-table-compass-display.js';
import { createTableDiscardPonds } from './create-table-discard-ponds.js';
import { createTableLightingDebugPanel } from './create-table-lighting-debug-panel.js';
import {
  bindTableLightingTuningController,
  createHandTileSolidColorMaterial,
  getTableLightingTuningValues,
  retuneHandTileSolidColorMaterial,
} from './hand-tile-materials.js';
import { createPaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import {
  applyTableLightingToPlayCanvasScene,
  createDefaultTableLightingTuning,
  createTableLightingTuningController,
} from './table-lighting-tuning.js';
import { applyTableCameraViewKind, createTableCameraViewController } from './table-camera-view.js';
import {
  bindTableDiscardAlignmentTuningController,
  createDefaultTableDiscardAlignmentTuning,
  createTableDiscardAlignmentTuningController,
} from './table-discard-alignment-tuning.js';
import {
  TABLE_CAMERA_FOV,
  TABLE_CAMERA_POSITION,
  TABLE_COMPASS_WIDGET_WORLD_HALF_EXTENT,
  TABLE_WORLD_EXTENT,
} from './table-world-layout.js';
import type { TableViewModel } from './table-view-model.js';
import { PAIFU_TABLE_SCENE_BUILD_STAMP } from './table-scene-build-stamp.js';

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
  canvas.dataset['paifuTableBuildStamp'] = PAIFU_TABLE_SCENE_BUILD_STAMP;
  const app = new Application(canvas, {
    mouse: new Mouse(canvas),
    touch: new TouchDevice(canvas),
    elementInput: new ElementInput(canvas, { useMouse: true, useTouch: true, useXr: false }),
    graphicsDeviceOptions: { antialias: true, alpha: false, preserveDrawingBuffer: false },
  });
  app.setCanvasFillMode(FILLMODE_NONE);
  app.setCanvasResolution(RESOLUTION_AUTO);
  app.start();

  const lightingTuning = createTableLightingTuningController(createDefaultTableLightingTuning());
  bindTableLightingTuningController(lightingTuning);
  const discardAlignmentTuning = createTableDiscardAlignmentTuningController(
    createDefaultTableDiscardAlignmentTuning(),
  );
  bindTableDiscardAlignmentTuningController(discardAlignmentTuning);
  const cameraViewController = createTableCameraViewController();
  applyTableLightingToPlayCanvasScene(app, lightingTuning.getValues());

  const tableCamera = createCamera(app, lightingTuning.getValues());
  configureTableCameraLayers(tableCamera);
  const tableSurface = createTableSurface(app);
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
  bindMatchRedFiveTileIdsFromRulesetAndCatalog(
    drawDiscardDemoRuleset.id,
    drawDiscardDemoRuleset.tileset.catalog.definitionIds,
  );
  // Prewarm hand sprites and flat faces so hand UI and discard ponds rarely wait on texture loads.
  for (const tileId of Object.values(TileId)) {
    const displayLabel = getTileDisplayLabel(tileId);
    void tileTextureCache.ensureHandSpriteLoaded(tileId, displayLabel);
    void tileTextureCache.ensureLoaded(tileId, displayLabel);
  }

  let hoveredHandTileIndex: number | undefined;

  const discardPonds = createTableDiscardPonds(app, tileTextureCache, compassSeats.getSeatAnchor);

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

  const applyLightingTuning = (): void => {
    const tuningValues = lightingTuning.getValues();
    applyTableLightingToPlayCanvasScene(app, tuningValues);
    const cameraComponent = tableCamera.camera;
    if (cameraComponent !== undefined) {
      cameraComponent.clearColor.set(
        tuningValues.cameraClearRed,
        tuningValues.cameraClearGreen,
        tuningValues.cameraClearBlue,
      );
    }
    const feltColor = new Color(
      tuningValues.tableFeltRed,
      tuningValues.tableFeltGreen,
      tuningValues.tableFeltBlue,
    );
    retuneHandTileSolidColorMaterial(tableSurface.material, feltColor);
    discardPonds.retuneFaceMaterials();
    compassDisplay.retuneWidgetMaterial();
    handScreenUi.retuneHandUiAppearance();
  };

  let lastViewModel: TableViewModel | undefined;

  const lightingDebugPanel = createTableLightingDebugPanel(
    lightingTuning,
    canvas.parentElement ?? document.body,
    PAIFU_TABLE_SCENE_BUILD_STAMP,
    {
      alignmentController: discardAlignmentTuning,
      cameraViewController,
    },
  );
  const unsubscribeLightingTuning = lightingTuning.subscribe(() => {
    applyLightingTuning();
  });
  const unsubscribeDiscardAlignment = discardAlignmentTuning.subscribe(() => {
    discardPonds.retuneFaceMaterials();
    if (lastViewModel !== undefined) {
      discardPonds.setSeatDiscards(lastViewModel.seats);
    }
  });
  const unsubscribeCameraView = cameraViewController.subscribe(() => {
    applyTableCameraViewKind(tableCamera, cameraViewController.getKind());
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
    lastViewModel = viewModel;
    bindMatchRedFiveTileIdsFromRulesetAndCatalog(viewModel.rulesetId, viewModel.tileCatalog);
    compassSeats.updateMarkers(viewModel);
    compassDisplay.update(viewModel);
    discardPonds.setSeatDiscards(viewModel.seats);
    const handSlotPoolSize = Math.max(viewModel.normalHandSize, viewModel.handTiles.length);
    handScreenUi.ensureHandSlotPoolCapacity(handSlotPoolSize);
    handScreenUi.setHandTiles(viewModel.handTiles);
    handScreenUi.updateHover(hoveredHandTileIndex);
  };

  const dumpDiscardEntityWorldPositions = (): {
    readonly name: string;
    readonly parentName: string;
    readonly worldX: number;
    readonly worldY: number;
    readonly worldZ: number;
    readonly localX: number;
    readonly localY: number;
    readonly localZ: number;
    readonly pitch: number;
    readonly yaw: number;
    readonly roll: number;
    readonly childNames: readonly string[];
  }[] => {
    const rows: {
      name: string;
      parentName: string;
      worldX: number;
      worldY: number;
      worldZ: number;
      localX: number;
      localY: number;
      localZ: number;
      pitch: number;
      yaw: number;
      roll: number;
      childNames: string[];
    }[] = [];
    const visit = (entity: Entity): void => {
      if (/^discard-\d+-\d+$/.test(entity.name) && entity.enabled) {
        const world = entity.getPosition();
        const local = entity.getLocalPosition();
        const euler = entity.getLocalEulerAngles();
        const parent = entity.parent;
        rows.push({
          name: entity.name,
          parentName: parent instanceof Entity ? parent.name : '',
          worldX: world.x,
          worldY: world.y,
          worldZ: world.z,
          localX: local.x,
          localY: local.y,
          localZ: local.z,
          pitch: euler.x,
          yaw: euler.y,
          roll: euler.z,
          childNames: entity.children.map((child) => child.name),
        });
      }
      for (const child of entity.children) {
        if (child instanceof Entity) {
          visit(child);
        }
      }
    };
    visit(app.root);
    return rows;
  };

  if (typeof globalThis !== 'undefined') {
    const debugGlobal = globalThis as {
      __paifuTableDebug?: {
        readonly getBuildStamp: () => string;
        readonly getLightingTuning: () => unknown;
        readonly getDiscardAlignmentTuning: () => unknown;
        readonly dumpDiscardWorldPositions: () => unknown;
        readonly dumpDiscardAlignmentCheck: () => unknown;
      };
    };
    debugGlobal.__paifuTableDebug = {
      getBuildStamp: () => PAIFU_TABLE_SCENE_BUILD_STAMP,
      getLightingTuning: () => lightingTuning.getValues(),
      getDiscardAlignmentTuning: () => discardAlignmentTuning.getValues(),
      dumpDiscardWorldPositions: dumpDiscardEntityWorldPositions,
      dumpDiscardAlignmentCheck: () => {
        const half = TABLE_COMPASS_WIDGET_WORLD_HALF_EXTENT;
        const rows = dumpDiscardEntityWorldPositions().map((row) => {
          const nameMatch = /^discard-(\d+)-(\d+)$/.exec(row.name);
          const seatIndex = nameMatch !== null ? Number(nameMatch[1]) : -1;
          const discardIndex = nameMatch !== null ? Number(nameMatch[2]) : -1;
          const overlapsCompass = Math.abs(row.worldX) < half && Math.abs(row.worldZ) < half;
          return { ...row, seatIndex, discardIndex, overlapsCompass };
        });
        return {
          buildStamp: PAIFU_TABLE_SCENE_BUILD_STAMP,
          compassHalfExtent: half,
          rows,
        };
      },
    };
  }

  return {
    setViewModel: syncViewModel,
    destroy: () => {
      if (typeof globalThis !== 'undefined') {
        const debugGlobal = globalThis as { __paifuTableDebug?: unknown };
        delete debugGlobal.__paifuTableDebug;
      }
      unsubscribeLightingTuning();
      unsubscribeDiscardAlignment();
      unsubscribeCameraView();
      lightingDebugPanel.destroy();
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
  entity.addComponent('render', { meshInstances: [meshInstance] });
  return entity;
}

function createCamera(
  app: AppBase,
  tuning: ReturnType<typeof createDefaultTableLightingTuning>,
): Entity {
  const camera = new Entity('camera');
  camera.addComponent('camera', {
    clearColor: new Color(tuning.cameraClearRed, tuning.cameraClearGreen, tuning.cameraClearBlue),
    fov: TABLE_CAMERA_FOV,
    nearClip: 0.1,
    farClip: 100,
  });
  camera.setPosition(TABLE_CAMERA_POSITION.x, TABLE_CAMERA_POSITION.y, TABLE_CAMERA_POSITION.z);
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
