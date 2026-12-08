import {
  type AppBase,
  type MouseEvent,
  Application,
  Color,
  Entity,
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
  const seatRoot = new Entity('seat-markers');
  const handRoot = new Entity('hand-tiles');
  app.root.addChild(seatRoot);
  app.root.addChild(handRoot);

  let tileRecords: TileEntityRecord[] = [];

  const onResize = (): void => {
    app.resizeCanvas();
  };
  window.addEventListener('resize', onResize);

  const unsubscribeTilePicking = attachTilePicking(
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
      unsubscribeTilePicking();
      app.destroy();
    },
  };
}

function createCamera(app: AppBase): Entity {
  const camera = new Entity('camera');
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
  const table = new Entity('table');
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
    const marker = new Entity(`seat-${seat.originalSeat}`);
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
    const tileEntity = new Entity(`tile-${handTile.tileId}`);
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
  const mouseDownHandle = mouse.on('mousedown', (event: MouseEvent) => {
    if (event.button !== MOUSEBUTTON_LEFT || !onDiscardTile) {
      return;
    }
    const cameraComponent = cameraEntity.camera;
    if (!cameraComponent) {
      return;
    }
    const rayOrigin = cameraComponent.screenToWorld(event.x, event.y, cameraComponent.nearClip);
    const rayFarWorld = cameraComponent.screenToWorld(event.x, event.y, cameraComponent.farClip);
    const rayDirection = rayFarWorld.clone().sub(rayOrigin).normalize();
    let closestDistance = Number.POSITIVE_INFINITY;
    let pickedTile: TileId | undefined;
    for (const record of getTileRecords()) {
      if (!record.isDiscardable) {
        continue;
      }
      const boxCenter = record.entity.getPosition();
      const boxHalfExtents = new Vec3(0.4, 0.08, 0.55);
      const intersectionDistance = intersectRayAxisAlignedBoundingBox(
        rayOrigin,
        rayDirection,
        boxCenter,
        boxHalfExtents,
      );
      if (intersectionDistance !== null && intersectionDistance < closestDistance) {
        closestDistance = intersectionDistance;
        pickedTile = record.tileId;
      }
    }
    if (pickedTile !== undefined) {
      onDiscardTile(pickedTile);
    }
  });
  return () => mouseDownHandle.off();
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
