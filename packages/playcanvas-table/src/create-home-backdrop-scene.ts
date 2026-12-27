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
import {
  createHandTileSolidColorMaterial,
  getTableLightingTuningValues,
} from './hand-tile-materials.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import {
  createDefaultTableLightingTuning,
  setTableLightingToPlayCanvasScene,
} from './table-lighting-tuning.js';
import { setTableCameraFramingForOriginalSeat } from './table-camera-framing.js';
import { getTableCameraTuningValues, TableCameraTuningKey } from './table-camera-tuning.js';
import { TABLE_WORLD_EXTENT } from './table-world-layout.js';

export type HomeBackdropSceneHandle = {
  readonly destroy: () => void;
};

/** Lightweight 3D table felt + camera for pre-auth shell pages (home HTML overlay). */
export function createHomeBackdropScene(canvas: HTMLCanvasElement): HomeBackdropSceneHandle {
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
  setTableCameraFramingForOriginalSeat(tableCamera, null);
  configureTableCameraLayers(tableCamera);
  createTableSurface(app);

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

  return {
    destroy: () => {
      resizeObserver.disconnect();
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

function createTableSurface(app: AppBase): void {
  const tuning = getTableLightingTuningValues();
  const feltGreen = new Color(tuning.tableFeltRed, tuning.tableFeltGreen, tuning.tableFeltBlue);
  const material = createHandTileSolidColorMaterial(feltGreen);
  const mesh = Mesh.fromGeometry(app.graphicsDevice, new BoxGeometry());
  const table = createMeshEntity(app, 'table', mesh, material);
  table.setLocalScale(TABLE_WORLD_EXTENT, 0.15, TABLE_WORLD_EXTENT);
  app.root.addChild(table);
}
