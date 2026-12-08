import {
  type AppBase,
  type Entity,
  type MouseEvent,
  Application,
  Color,
  Entity as PcEntity,
  FILLMODE_FILL_WINDOW,
  MOUSEBUTTON_LEFT,
  Mouse,
  RESOLUTION_AUTO,
  StandardMaterial,
  TouchDevice,
  Vec3,
} from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
import type { TableHandTile, TableViewModel } from './table-view-model.js';

export type TableSceneOptions = {
  readonly canvas: HTMLCanvasElement;
  readonly onDiscardTile?: (tileId: TileId) => void;
};

export type TableSceneHandle = {
  readonly setViewModel: (viewModel: TableViewModel) => void;
  readonly destroy: () => void;
};

type TileEntityRecord = {
  readonly entity: Entity;
  readonly tileId: TileId;
  readonly isDiscardable: boolean;
};

export function createTableScene(options: TableSceneOptions): TableSceneHandle {
  const app = new Application(options.canvas, {
    mouse: new Mouse(options.canvas),
    touch: new TouchDevice(options.canvas),
    graphicsDeviceOptions: { antialias: true, alpha: false },
  });
  app.setCanvasFillMode(FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(RESOLUTION_AUTO);
  app.start();

  const camera = createCamera(app);
  const table = createTableSurface(app);
  const seatRoot = new PcEntity('seat-markers');
  const handRoot = new PcEntity('hand-tiles');
  app.root.addChild(seatRoot);
  app.root.addChild(handRoot);

  let tileRecords: TileEntityRecord[] = [];

  const onResize = (): void => {
    app.resizeCanvas();
  };
  window.addEventListener('resize', onResize);

  const detachTilePicking = attachTilePicking(
    app,
    camera,
    () => tileRecords,
    options.onDiscardTile,
  );

  const syncViewModel = (viewModel: TableViewModel): void => {
    updateSeatMarkers(seatRoot, viewModel);
    tileRecords = rebuildHandTiles(handRoot, viewModel.handTiles);
  };

  return {
    setViewModel: syncViewModel,
    destroy: () => {
      window.removeEventListener('resize', onResize);
      detachTilePicking();
      app.destroy();
    },
  };
}

function createCamera(app: AppBase): Entity {
  const camera = new PcEntity('camera');
  camera.addComponent('camera', {
    clearColor: new Color(0.12, 0.14, 0.18),
    fov: 45,
    nearClip: 0.1,
    farClip: 100,
  });
  camera.setPosition(0, 7, 9);
  camera.lookAt(0, 0, 0);
  app.root.addChild(camera);
  return camera;
}

function createTableSurface(app: AppBase): Entity {
  const table = new PcEntity('table');
  table.addComponent('render', { type: 'box' });
  table.setLocalScale(6, 0.15, 6);
  const material = new StandardMaterial();
  material.diffuse = new Color(0.12, 0.45, 0.28);
  material.update();
  table.render!.material = material;
  app.root.addChild(table);
  return table;
}

function updateSeatMarkers(root: Entity, viewModel: TableViewModel): void {
  root.children.forEach((child) => child.destroy());
  const compassOffsets = [
    new Vec3(0, 0.2, -2.4),
    new Vec3(2.4, 0.2, 0),
    new Vec3(0, 0.2, 2.4),
    new Vec3(-2.4, 0.2, 0),
  ];
  viewModel.seats.forEach((seat, index) => {
    const marker = new PcEntity(`seat-${seat.originalSeat}`);
    marker.addComponent('render', { type: 'cylinder' });
    marker.setLocalScale(0.6, 0.08, 0.6);
    marker.setPosition(compassOffsets[index] ?? new Vec3(0, 0.2, 0));
    const material = new StandardMaterial();
    if (!seat.isOccupied) {
      material.diffuse = new Color(0.25, 0.25, 0.25);
    } else if (seat.originalSeat === viewModel.selfOriginalSeat) {
      material.diffuse = new Color(0.85, 0.7, 0.2);
    } else {
      material.diffuse = new Color(0.35, 0.45, 0.75);
    }
    material.update();
    marker.render!.material = material;
    root.addChild(marker);
  });
}

function rebuildHandTiles(root: Entity, handTiles: readonly TableHandTile[]): TileEntityRecord[] {
  root.children.forEach((child) => child.destroy());
  const records: TileEntityRecord[] = [];
  const spacing = 0.95;
  const startX = (-(handTiles.length - 1) * spacing) / 2;
  handTiles.forEach((handTile, index) => {
    const tileEntity = new PcEntity(`tile-${handTile.tileId}`);
    tileEntity.addComponent('render', { type: 'box' });
    tileEntity.setLocalScale(0.75, 0.12, 1);
    tileEntity.setPosition(startX + index * spacing, 0.35, 2.6);
    const material = new StandardMaterial();
    if (handTile.isDiscardable) {
      material.diffuse = new Color(0.95, 0.92, 0.85);
      material.emissive = new Color(0.15, 0.12, 0.05);
    } else {
      material.diffuse = new Color(0.75, 0.72, 0.68);
    }
    material.update();
    tileEntity.render!.material = material;
    root.addChild(tileEntity);
    records.push({
      entity: tileEntity,
      tileId: handTile.tileId,
      isDiscardable: handTile.isDiscardable,
    });
  });
  return records;
}

function attachTilePicking(
  app: AppBase,
  cameraEntity: Entity,
  getTileRecords: () => readonly TileEntityRecord[],
  onDiscardTile: ((tileId: TileId) => void) | undefined,
): () => void {
  const mouse = app.mouse;
  if (!mouse) {
    return () => undefined;
  }
  const handle = mouse.on('mousedown', (event: MouseEvent) => {
    if (event.button !== MOUSEBUTTON_LEFT || !onDiscardTile) {
      return;
    }
    const camera = cameraEntity.camera;
    if (!camera) {
      return;
    }
    const from = camera.screenToWorld(event.x, event.y, camera.nearClip);
    const to = camera.screenToWorld(event.x, event.y, camera.farClip);
    const direction = to.clone().sub(from).normalize();
    let closestDistance = Number.POSITIVE_INFINITY;
    let pickedTile: TileId | undefined;
    for (const record of getTileRecords()) {
      if (!record.isDiscardable) {
        continue;
      }
      const center = record.entity.getPosition();
      const halfExtents = new Vec3(0.4, 0.08, 0.55);
      const hit = intersectRayAabb(from, direction, center, halfExtents);
      if (hit !== null && hit < closestDistance) {
        closestDistance = hit;
        pickedTile = record.tileId;
      }
    }
    if (pickedTile !== undefined) {
      onDiscardTile(pickedTile);
    }
  });
  return () => handle.off();
}

function intersectRayAabb(
  origin: Vec3,
  direction: Vec3,
  center: Vec3,
  halfExtents: Vec3,
): number | null {
  const minX = center.x - halfExtents.x;
  const maxX = center.x + halfExtents.x;
  const minY = center.y - halfExtents.y;
  const maxY = center.y + halfExtents.y;
  const minZ = center.z - halfExtents.z;
  const maxZ = center.z + halfExtents.z;

  let tMin = 0;
  let tMax = Number.POSITIVE_INFINITY;

  const axes: Array<{
    readonly originComponent: number;
    readonly directionComponent: number;
    readonly min: number;
    readonly max: number;
  }> = [
    { originComponent: origin.x, directionComponent: direction.x, min: minX, max: maxX },
    { originComponent: origin.y, directionComponent: direction.y, min: minY, max: maxY },
    { originComponent: origin.z, directionComponent: direction.z, min: minZ, max: maxZ },
  ];

  for (const axis of axes) {
    if (Math.abs(axis.directionComponent) < 1e-6) {
      if (axis.originComponent < axis.min || axis.originComponent > axis.max) {
        return null;
      }
      continue;
    }
    const inv = 1 / axis.directionComponent;
    let t1 = (axis.min - axis.originComponent) * inv;
    let t2 = (axis.max - axis.originComponent) * inv;
    if (t1 > t2) {
      const swap = t1;
      t1 = t2;
      t2 = swap;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) {
      return null;
    }
  }
  if (tMin < 0) {
    return tMax >= 0 ? 0 : null;
  }
  return tMin;
}
