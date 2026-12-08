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
  PlaneGeometry,
  RESOLUTION_AUTO,
  StandardMaterial,
  Texture,
  TouchDevice,
  Vec3,
} from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
import { createTileLabelTexture } from './create-tile-label-texture.js';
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
  readonly displayLabel: string;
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

  configureSceneAppearance(app);
  const camera = createCamera(app);
  createTableSurface(app);
  const seatRoot = new Entity('seat-markers');
  const handRoot = new Entity('hand-tiles');
  app.root.addChild(seatRoot);
  app.root.addChild(handRoot);

  let tileRecords: TileEntityRecord[] = [];
  let handTileLabelTextures: Texture[] = [];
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
    updateSeatMarkers(app, seatRoot, viewModel);
    hoveredTileId = undefined;
    destroyHandTileLabelTextures(handTileLabelTextures);
    tileRecords = rebuildHandTiles(app, handRoot, viewModel.handTiles, handTileLabelTextures);
  };

  return {
    setViewModel: syncViewModel,
    destroy: () => {
      resizeObserver.disconnect();
      unsubscribeTilePicking();
      destroyHandTileLabelTextures(handTileLabelTextures);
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
  camera.setPosition(0, 6.2, 7.5);
  camera.lookAt(0, 0.15, 0);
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

function destroyHandTileLabelTextures(textures: Texture[]): void {
  for (const texture of textures) {
    texture.destroy();
  }
  textures.length = 0;
}

function createLabelFaceMaterial(labelTexture: Texture): StandardMaterial {
  const material = new StandardMaterial();
  applyUnlitMaterial(material);
  material.diffuseMap = labelTexture;
  material.emissiveMap = labelTexture;
  material.diffuse = new Color(1, 1, 1);
  material.emissive = new Color(1, 1, 1);
  material.update();
  return material;
}

function attachTileLabelFace(
  application: AppBase,
  tileEntity: Entity,
  handTile: TableHandTile,
  labelTextures: Texture[],
): void {
  const labelTexture = createTileLabelTexture(application.graphicsDevice, handTile.displayLabel);
  labelTextures.push(labelTexture);
  const labelMesh = Mesh.fromGeometry(application.graphicsDevice, new PlaneGeometry());
  const labelEntity = createMeshEntity(
    application,
    'tile-label',
    labelMesh,
    createLabelFaceMaterial(labelTexture),
  );
  labelEntity.setLocalPosition(0, 0.502, 0);
  labelEntity.setLocalEulerAngles(-90, 0, 0);
  labelEntity.setLocalScale(0.88, 1, 0.92);
  tileEntity.addChild(labelEntity);
}

function rebuildHandTiles(
  application: AppBase,
  root: Entity,
  handTiles: readonly TableHandTile[],
  labelTextures: Texture[],
): TileEntityRecord[] {
  root.children.forEach((child) => child.destroy());
  const records: TileEntityRecord[] = [];
  const spacing = 0.95;
  const startX = (-(handTiles.length - 1) * spacing) / 2;
  handTiles.forEach((handTile, index) => {
    const material = new StandardMaterial();
    applyHandTileMaterial(material, handTile, false);
    material.update();
    const tileMesh = Mesh.fromGeometry(application.graphicsDevice, new BoxGeometry());
    const tileEntity = createMeshEntity(
      application,
      `tile-${handTile.tileId}-${index}`,
      tileMesh,
      material,
    );
    tileEntity.setLocalScale(0.75, 0.12, 1);
    tileEntity.setPosition(startX + index * spacing, 0.35, 2.6);
    attachTileLabelFace(application, tileEntity, handTile, labelTextures);
    root.addChild(tileEntity);
    records.push({
      entity: tileEntity,
      tileId: handTile.tileId,
      displayLabel: handTile.displayLabel,
      isDiscardable: handTile.isDiscardable,
    });
  });
  return records;
}

function getEntityStandardMaterial(entity: Entity): StandardMaterial | undefined {
  const render = entity.render;
  if (!render) {
    return undefined;
  }
  const instanceMaterial = render.meshInstances[0]?.material;
  if (instanceMaterial instanceof StandardMaterial) {
    return instanceMaterial;
  }
  if (render.material instanceof StandardMaterial) {
    return render.material;
  }
  return undefined;
}

function applyHandTileMaterial(
  material: StandardMaterial,
  handTile: TableHandTile,
  isHovered: boolean,
): void {
  applyUnlitMaterial(material);
  let tileColor: Color;
  if (!handTile.isDiscardable) {
    tileColor = new Color(0.52, 0.55, 0.6);
  } else if (isHovered) {
    tileColor = new Color(0.72, 0.98, 0.78);
  } else {
    tileColor = new Color(0.98, 0.95, 0.88);
  }
  material.diffuse = tileColor;
  material.emissive = tileColor;
}

function updateHandTileMaterials(
  tileRecords: readonly TileEntityRecord[],
  hoveredTileId: TileId | undefined,
): void {
  for (const record of tileRecords) {
    const material = getEntityStandardMaterial(record.entity);
    if (material === undefined) {
      continue;
    }
    applyHandTileMaterial(
      material,
      {
        tileId: record.tileId,
        displayLabel: record.displayLabel,
        isDiscardable: record.isDiscardable,
      },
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
