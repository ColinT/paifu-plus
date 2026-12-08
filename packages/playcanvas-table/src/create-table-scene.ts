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
import { createHandScreenUi } from './create-hand-screen-ui.js';
import { createTableCompassSeatAnchors } from './create-table-compass-seats.js';
import { createTableCompassDisplay } from './create-table-compass-display.js';
import { createTableDiscardPonds } from './create-table-discard-ponds.js';
import { createPaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import {
  TABLE_CAMERA_FOV,
  TABLE_CAMERA_POSITION,
  TABLE_WORLD_EXTENT,
} from './table-world-layout.js';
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

  configureSceneAppearance(app);
  const tableCamera = createCamera(app);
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
    readonly x: number;
    readonly y: number;
    readonly z: number;
  }[] => {
    const rows: { name: string; x: number; y: number; z: number }[] = [];
    const visit = (entity: Entity): void => {
      if (entity.name.startsWith('discard-') && entity.enabled) {
        const position = entity.getPosition();
        rows.push({
          name: entity.name,
          x: position.x,
          y: position.y,
          z: position.z,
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
        readonly dumpDiscardWorldPositions: () => unknown;
        readonly dumpDiscardAlignmentCheck: () => unknown;
      };
    };
    debugGlobal.__paifuTableDebug = {
      dumpDiscardWorldPositions: dumpDiscardEntityWorldPositions,
      dumpDiscardAlignmentCheck: () => {
        const half = 0.62;
        const rows = dumpDiscardEntityWorldPositions().map((row) => {
          const nameMatch = /^discard-(\d+)-(\d+)$/.exec(row.name);
          const seatIndex = nameMatch !== null ? Number(nameMatch[1]) : -1;
          const discardIndex = nameMatch !== null ? Number(nameMatch[2]) : -1;
          const overlapsCompass = Math.abs(row.x) < half && Math.abs(row.z) < half;
          return { ...row, seatIndex, discardIndex, overlapsCompass };
        });
        return { compassHalfExtent: half, rows };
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
      resizeObserver.disconnect();
      tileTextureCache.destroy();
      app.destroy();
    },
  };
}

function configureSceneAppearance(app: AppBase): void {
  app.scene.ambientLight = new Color(0.45, 0.48, 0.52);
  app.scene.exposure = 1.2;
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

function createTableSurface(app: AppBase): Entity {
  const feltGreen = new Color(0.16, 0.55, 0.34);
  const mesh = Mesh.fromGeometry(app.graphicsDevice, new BoxGeometry());
  const table = createMeshEntity(app, 'table', mesh, createColoredMaterial(feltGreen));
  table.setLocalScale(TABLE_WORLD_EXTENT, 0.15, TABLE_WORLD_EXTENT);
  app.root.addChild(table);
  return table;
}
