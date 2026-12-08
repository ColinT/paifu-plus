import {
  type AppBase,
  Color,
  Entity,
  Mesh,
  MeshInstance,
  PlaneGeometry,
  StandardMaterial,
  Vec2,
  Vec3,
} from 'playcanvas';
import { createCompassLabelTexture } from './compass-label-texture.js';
import {
  createHandTileFaceMaterial,
  createHandTileSolidColorMaterial,
} from './hand-tile-materials.js';
import {
  COMPASS_SEAT_WORLD_POSITIONS,
  TABLE_FELT_TOP_Y,
  getDiscardPondTileYawDegreesForSeat,
} from './table-world-layout.js';
import type { TableViewModel } from './table-view-model.js';

const COMPASS_CENTER_HALF_EXTENTS = new Vec2(0.72, 0.46);
const COMPASS_SEAT_PANEL_HALF_EXTENTS = new Vec2(0.34, 0.26);
/** Seat score plaques sit between table center and compass markers. */
const COMPASS_SEAT_PANEL_POSITION_FRACTION = 0.34;

const COMPASS_LABEL_SURFACE_Y_OFFSET = 0.004;

type CompassLabelPlane = {
  readonly entity: Entity;
  readonly halfExtents: Vec2;
  texture: import('playcanvas').Texture | undefined;
  material: StandardMaterial | undefined;
  textKey: string;
};

export type TableCompassDisplaySetup = {
  readonly update: (viewModel: TableViewModel) => void;
};

function getSeatPanelWorldPosition(seatIndex: number): Vec3 {
  const seatPosition = COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? new Vec3(0, 0.2, 0);
  return new Vec3(
    seatPosition.x * COMPASS_SEAT_PANEL_POSITION_FRACTION,
    TABLE_FELT_TOP_Y + COMPASS_LABEL_SURFACE_Y_OFFSET,
    seatPosition.z * COMPASS_SEAT_PANEL_POSITION_FRACTION,
  );
}

export function createTableCompassDisplay(
  application: AppBase,
  root: Entity,
): TableCompassDisplaySetup {
  const centerPlane = createCompassLabelPlane(
    application,
    root,
    'compass-center',
    COMPASS_CENTER_HALF_EXTENTS,
    new Vec3(0, TABLE_FELT_TOP_Y + COMPASS_LABEL_SURFACE_Y_OFFSET, 0),
    0,
  );
  const seatPlanes: CompassLabelPlane[] = [];
  for (let seatIndex = 0; seatIndex < COMPASS_SEAT_WORLD_POSITIONS.length; seatIndex += 1) {
    const seatPosition = COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? new Vec3(0, 0.2, 0);
    seatPlanes.push(
      createCompassLabelPlane(
        application,
        root,
        `compass-seat-panel-${seatIndex}`,
        COMPASS_SEAT_PANEL_HALF_EXTENTS,
        getSeatPanelWorldPosition(seatIndex),
        getDiscardPondTileYawDegreesForSeat(seatPosition),
      ),
    );
  }

  const applyLabelText = (plane: CompassLabelPlane, lines: readonly string[]): void => {
    const textKey = lines.join('\n');
    if (plane.textKey === textKey) {
      return;
    }
    plane.textKey = textKey;
    plane.texture?.destroy();
    plane.material?.destroy();
    const texture = createCompassLabelTexture(application.graphicsDevice, lines);
    plane.texture = texture;
    const material = createHandTileFaceMaterial(texture, true);
    plane.material = material;
    const meshInstance = plane.entity.render?.meshInstances[0];
    if (meshInstance !== undefined) {
      meshInstance.material = material;
    }
  };

  const update = (viewModel: TableViewModel): void => {
    const center = viewModel.compassCenter;
    applyLabelText(centerPlane, [
      center.roundWindLine,
      `Riichi ${center.riichiSticks}`,
      `Wall ${center.wallRemaining}`,
    ]);

    viewModel.seats.forEach((seat, seatIndex) => {
      const seatPlane = seatPlanes[seatIndex];
      if (seatPlane === undefined) {
        return;
      }
      const lines: string[] = [];
      const windLine = seat.isDealer ? `${seat.seatWindLabel} (D)` : seat.seatWindLabel;
      lines.push(windLine);
      if (seat.isOccupied) {
        lines.push(String(seat.score));
        if (seat.isRiichi) {
          lines.push('Riichi');
        }
      } else {
        lines.push('—');
      }
      applyLabelText(seatPlane, lines);
    });
  };

  return { update };
}

function createCompassLabelPlane(
  application: AppBase,
  root: Entity,
  name: string,
  halfExtents: Vec2,
  worldPosition: Vec3,
  yawDegrees: number,
): CompassLabelPlane {
  const entity = new Entity(name);
  entity.setPosition(worldPosition.x, worldPosition.y, worldPosition.z);
  entity.setEulerAngles(0, yawDegrees, 0);
  const mesh = Mesh.fromGeometry(
    application.graphicsDevice,
    new PlaneGeometry({
      halfExtents,
      widthSegments: 1,
      lengthSegments: 1,
    }),
  );
  const material = createHandTileSolidColorMaterial(new Color(0.12, 0.14, 0.18));
  entity.addComponent('render', { meshInstances: [new MeshInstance(mesh, material)] });
  root.addChild(entity);
  return {
    entity,
    halfExtents,
    texture: undefined,
    material,
    textKey: '',
  };
}
