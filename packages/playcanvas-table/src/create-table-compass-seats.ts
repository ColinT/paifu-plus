import {
  type AppBase,
  Color,
  CylinderGeometry,
  Entity,
  Mesh,
  MeshInstance,
  StandardMaterial,
  Vec3,
} from 'playcanvas';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import { COMPASS_SEAT_WORLD_POSITIONS } from './table-world-layout.js';
import type { TableViewModel } from './table-view-model.js';

export const COMPASS_SEAT_COUNT = COMPASS_SEAT_WORLD_POSITIONS.length;

export type TableCompassSeatAnchors = {
  readonly updateMarkers: (viewModel: TableViewModel) => void;
  readonly getSeatAnchor: (seatIndex: number) => Entity;
};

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

export function createTableCompassSeatAnchors(
  application: AppBase,
  root: Entity,
): TableCompassSeatAnchors {
  const cylinderMesh = Mesh.fromGeometry(application.graphicsDevice, new CylinderGeometry());
  const seatAnchors: Entity[] = [];

  for (let seatIndex = 0; seatIndex < COMPASS_SEAT_COUNT; seatIndex += 1) {
    const seatWorldPosition = COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? new Vec3(0, 0.2, 0);
    const anchor = new Entity(`compass-seat-${seatIndex}`);
    anchor.setPosition(seatWorldPosition.x, seatWorldPosition.y, seatWorldPosition.z);
    root.addChild(anchor);

    const marker = new Entity('marker');
    const meshInstance = new MeshInstance(cylinderMesh, createColoredMaterial(new Color(1, 1, 1)));
    marker.addComponent(PlayCanvasEntityComponentName.Render, { meshInstances: [meshInstance] });
    marker.setLocalScale(0.6, 0.08, 0.6);
    anchor.addChild(marker);

    seatAnchors.push(anchor);
  }

  const updateMarkers = (viewModel: TableViewModel): void => {
    viewModel.seats.forEach((seat, seatIndex) => {
      const anchor = seatAnchors[seatIndex];
      if (anchor === undefined) {
        return;
      }
      const markerChild = anchor.children[0];
      if (!(markerChild instanceof Entity)) {
        return;
      }
      const render = markerChild.render;
      if (render === undefined || render.meshInstances.length === 0) {
        return;
      }
      let markerColor: Color;
      if (!seat.isOccupied) {
        markerColor = new Color(0.32, 0.34, 0.38);
      } else if (seat.originalSeat === viewModel.selfOriginalSeat) {
        markerColor = new Color(0.92, 0.76, 0.28);
      } else {
        markerColor = new Color(0.42, 0.55, 0.88);
      }
      const material = render.meshInstances[0]?.material;
      if (material instanceof StandardMaterial) {
        material.diffuse = markerColor;
        material.emissive = markerColor;
        material.update();
      }
    });
  };

  const getSeatAnchor = (seatIndex: number): Entity => {
    const anchor = seatAnchors[seatIndex];
    if (anchor === undefined) {
      throw new Error(`Compass seat anchor index ${seatIndex} is out of range.`);
    }
    return anchor;
  };

  return { updateMarkers, getSeatAnchor };
}
