import {
  type AppBase,
  Color,
  Entity,
  Mesh,
  MeshInstance,
  PlaneGeometry,
  StandardMaterial,
  Texture,
  Vec2,
} from 'playcanvas';
import {
  type TableCompassWidgetModel,
  type TableCompassWidgetSeatSlot,
  buildTableCompassWidgetModel,
} from './build-table-compass-widget-model.js';
import { createCompassWidgetTexture } from './create-compass-widget-texture.js';
import {
  createHandTileSolidColorMaterial,
  createTableFeltFaceMaterial,
  setTableFeltFaceMaterial,
} from './hand-tile-materials.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import { TableCompassWidgetSlot } from './table-compass-widget-slot.js';
import { TABLE_COMPASS_WIDGET_WORLD_HALF_EXTENT, TABLE_FELT_TOP_Y } from './table-world-layout.js';
import type { TableViewModel } from './table-view-model.js';

const COMPASS_LABEL_SURFACE_Y_OFFSET = 0.006;

type CompassWidgetPlane = {
  readonly entity: Entity;
  texture: Texture | undefined;
  material: StandardMaterial | undefined;
  textKey: string;
};

export type TableCompassDisplaySetup = {
  readonly update: (viewModel: TableViewModel) => void;
  readonly setCompassWidgetMaterial: () => void;
};

export function createTableCompassDisplay(
  application: AppBase,
  root: Entity,
): TableCompassDisplaySetup {
  const widgetPlane = createCompassWidgetPlane(application, root);

  const update = (viewModel: TableViewModel): void => {
    const widgetModel = buildTableCompassWidgetModel(
      viewModel.selfOriginalSeat,
      viewModel.compassCenter,
      viewModel.seats,
    );
    const textKey = getCompassWidgetModelKey(widgetModel);
    if (widgetPlane.textKey === textKey) {
      return;
    }
    widgetPlane.textKey = textKey;
    widgetPlane.texture?.destroy();
    widgetPlane.material?.destroy();
    const texture = createCompassWidgetTexture(application.graphicsDevice, widgetModel);
    widgetPlane.texture = texture;
    const material = createTableFeltFaceMaterial(texture, true);
    widgetPlane.material = material;
    const meshInstance = widgetPlane.entity.render?.meshInstances[0];
    if (meshInstance !== undefined) {
      meshInstance.material = material;
    }
  };

  const setCompassWidgetMaterial = (): void => {
    if (widgetPlane.material === undefined) {
      return;
    }
    setTableFeltFaceMaterial(widgetPlane.material, true);
  };

  return { update, setCompassWidgetMaterial };
}

function getCompassWidgetModelKey(widgetModel: TableCompassWidgetModel): string {
  return [
    widgetModel.roundTitle,
    widgetModel.wallRemaining,
    widgetModel.riichiSticks,
    widgetModel.diceRoll.values.join(','),
    widgetModel.diceRoll.total,
    TableCompassWidgetSlot.Bottom,
    serializeSeatSlot(widgetModel.slots[TableCompassWidgetSlot.Bottom]),
    TableCompassWidgetSlot.Right,
    serializeSeatSlot(widgetModel.slots[TableCompassWidgetSlot.Right]),
    TableCompassWidgetSlot.Top,
    serializeSeatSlot(widgetModel.slots[TableCompassWidgetSlot.Top]),
    TableCompassWidgetSlot.Left,
    serializeSeatSlot(widgetModel.slots[TableCompassWidgetSlot.Left]),
  ].join('|');
}

function serializeSeatSlot(seatSlot: TableCompassWidgetSeatSlot): string {
  return [
    seatSlot.seatWind,
    seatSlot.score,
    seatSlot.isDealer,
    seatSlot.isRiichi,
    seatSlot.isOccupied,
    seatSlot.isSelf,
  ].join(',');
}

function createCompassWidgetPlane(application: AppBase, root: Entity): CompassWidgetPlane {
  const halfExtent = TABLE_COMPASS_WIDGET_WORLD_HALF_EXTENT;
  const entity = new Entity('compass-widget');
  entity.setPosition(0, TABLE_FELT_TOP_Y + COMPASS_LABEL_SURFACE_Y_OFFSET, 0);
  entity.setEulerAngles(0, 0, 0);
  const mesh = Mesh.fromGeometry(
    application.graphicsDevice,
    new PlaneGeometry({
      halfExtents: new Vec2(halfExtent, halfExtent),
      widthSegments: 1,
      lengthSegments: 1,
    }),
  );
  const material = createHandTileSolidColorMaterial(new Color(0.1, 0.11, 0.13));
  entity.addComponent(PlayCanvasEntityComponentName.Render, {
    meshInstances: [new MeshInstance(mesh, material)],
  });
  root.addChild(entity);
  return {
    entity,
    texture: undefined,
    material,
    textKey: '',
  };
}
