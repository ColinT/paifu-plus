import {
  type AppBase,
  type MouseEvent,
  Application,
  Color,
  Entity,
  FILLMODE_NONE,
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
  const canvas = options.canvas;
  const app = new Application(canvas, {
    mouse: new Mouse(canvas),
    touch: new TouchDevice(canvas),
    graphicsDeviceOptions: { antialias: true, alpha: false },
  });
  app.setCanvasFillMode(FILLMODE_NONE);
  app.setCanvasResolution(RESOLUTION_AUTO);
  app.start();

  createSceneLighting(app);
  const camera = createCamera(app);
  createTableSurface(app);
  const seatRoot = new Entity('seat-markers');
  const handRoot = new Entity('hand-tiles');
  app.root.addChild(seatRoot);
  app.root.addChild(handRoot);

  let tileRecords: TileEntityRecord[] = [];
  let hoveredTileId: TileId | undefined;

  const resizeCanvasToElement = (): void => {
    const width = Math.max(1, Math.floor(canvas.clientWidth));
    const height = Math.max(1, Math.floor(canvas.clientHeight));
    app.resizeCanvas(width, height);
  };
  resizeCanvasToElement();
  const resizeObserver = new ResizeObserver(() => resizeCanvasToElement());
  resizeObserver.observe(canvas);

  const pickTileAtPointer = (pointerX: number, pointerY: number): TileId | undefined =>
    pickDiscardableTileFromPointer(camera, tileRecords, pointerX, pointerY);

  const unsubscribeTilePicking = attachTilePicking(
    app,
    pickTileAtPointer,
    (pointerX, pointerY) => {
      const nextHovered = pickTileAtPointer(pointerX, pointerY);
      if (nextHovered === hoveredTileId) {
        return;
      }
      hoveredTileId = nextHovered;
      updateHandTileMaterials(tileRecords, hoveredTileId);
    },
    options.onDiscardTile,
  );

  const syncViewModel = (viewModel: TableViewModel): void => {
    updateSeatMarkers(seatRoot, viewModel);
    hoveredTileId = undefined;
    tileRecords = rebuildHandTiles(handRoot, viewModel.handTiles);
  };

  return {
    setViewModel: syncViewModel,
    destroy: () => {
      resizeObserver.disconnect();
      unsubscribeTilePicking();
      app.destroy();
    },
  };
}

function createSceneLighting(app: AppBase): void {
  const ambient = new Entity('ambient-light');
  ambient.addComponent('light', {
    type: 'directional',
    color: new Color(1, 0.98, 0.94),
    intensity: 1.1,
    castShadows: false,
  });
  ambient.setEulerAngles(52, 35, 0);
  app.root.addChild(ambient);

  const fill = new Entity('fill-light');
  fill.addComponent('light', {
    type: 'directional',
    color: new Color(0.75, 0.85, 1),
    intensity: 0.35,
    castShadows: false,
  });
  fill.setEulerAngles(18, -120, 0);
  app.root.addChild(fill);
}

function createCamera(app: AppBase): Entity {
  const camera = new Entity('camera');
  camera.addComponent('camera', {
    clearColor: new Color(0.12, 0.14, 0.18),
    fov: 45,
    nearClip: 0.1,
    farClip: 100,
  });
  camera.setPosition(0, 6.2, 7.5);
  camera.lookAt(0, 0.15, 0);
  app.root.addChild(camera);
  return camera;
}

function createTableSurface(app: AppBase): Entity {
  const table = new Entity('table');
  table.addComponent('render', { type: 'box' });
  table.setLocalScale(6, 0.15, 6);
  const material = new StandardMaterial();
  material.diffuse = new Color(0.1, 0.42, 0.26);
  material.emissive = new Color(0.04, 0.14, 0.08);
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
    applyHandTileMaterial(material, handTile, false);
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

function applyHandTileMaterial(
  material: StandardMaterial,
  handTile: TableHandTile,
  isHovered: boolean,
): void {
  if (!handTile.isDiscardable) {
    material.diffuse = new Color(0.42, 0.45, 0.5);
    material.emissive = new Color(0, 0, 0);
    return;
  }
  if (isHovered) {
    material.diffuse = new Color(1, 0.98, 0.92);
    material.emissive = new Color(0.35, 0.72, 0.45);
    return;
  }
  material.diffuse = new Color(0.94, 0.91, 0.84);
  material.emissive = new Color(0.08, 0.1, 0.06);
}

function updateHandTileMaterials(
  tileRecords: readonly TileEntityRecord[],
  hoveredTileId: TileId | undefined,
): void {
  for (const record of tileRecords) {
    const render = record.entity.render;
    if (!render?.material || !(render.material instanceof StandardMaterial)) {
      continue;
    }
    const material = render.material;
    applyHandTileMaterial(
      material,
      { tileId: record.tileId, isDiscardable: record.isDiscardable },
      record.tileId === hoveredTileId,
    );
    material.update();
  }
}

function pickDiscardableTileFromPointer(
  cameraEntity: Entity,
  tileRecords: readonly TileEntityRecord[],
  pointerX: number,
  pointerY: number,
): TileId | undefined {
  const cameraComponent = cameraEntity.camera;
  if (!cameraComponent) {
    return undefined;
  }
  const rayOrigin = cameraComponent.screenToWorld(pointerX, pointerY, cameraComponent.nearClip);
  const rayFarWorld = cameraComponent.screenToWorld(pointerX, pointerY, cameraComponent.farClip);
  const rayDirection = rayFarWorld.clone().sub(rayOrigin).normalize();
  let closestDistance = Number.POSITIVE_INFINITY;
  let pickedTile: TileId | undefined;
  for (const record of tileRecords) {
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
  return pickedTile;
}

function attachTilePicking(
  app: AppBase,
  pickTileAtPointer: (pointerX: number, pointerY: number) => TileId | undefined,
  onPointerMove: (pointerX: number, pointerY: number) => void,
  onDiscardTile: ((tileId: TileId) => void) | undefined,
): () => void {
  const mouse = app.mouse;
  if (!mouse) {
    return () => undefined;
  }
  const mouseMoveHandle = mouse.on('mousemove', (event: MouseEvent) => {
    onPointerMove(event.x, event.y);
  });
  const mouseDownHandle = mouse.on('mousedown', (event: MouseEvent) => {
    if (event.button !== MOUSEBUTTON_LEFT || !onDiscardTile) {
      return;
    }
    const pickedTile = pickTileAtPointer(event.x, event.y);
    if (pickedTile !== undefined) {
      onDiscardTile(pickedTile);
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
