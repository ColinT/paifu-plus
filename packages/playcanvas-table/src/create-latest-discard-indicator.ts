import { Color, Entity, MeshInstance, type AppBase } from 'playcanvas';
import { createRhomboidIndicatorMesh } from './create-rhomboid-indicator-mesh.js';
import { createHandTileSolidColorMaterial } from './hand-tile-materials.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import { DISCARD_TILE_WORLD_THICKNESS, DISCARD_TILE_WORLD_WIDTH } from './table-world-layout.js';

/** Horizontal (left/right point-to-point) footprint vs a discard tile's width. */
const LATEST_DISCARD_INDICATOR_WIDTH_FRACTION = 0.45;

/** Vertical (top/bottom point-to-point) extent vs a discard tile's width; the long axis stands upright. */
const LATEST_DISCARD_INDICATOR_HEIGHT_FRACTION = 0.85;

/** Prism depth (front/back) vs a discard tile's width. */
const LATEST_DISCARD_INDICATOR_THICKNESS_FRACTION = 0.14;

/** Base gap above the discard tile's top face, in discard-tile widths, before bobbing is applied. */
const LATEST_DISCARD_INDICATOR_FLOAT_HEIGHT_FRACTION = 1.4;

/** Bobbing amplitude, in discard-tile widths, applied on top of the base float height. */
const LATEST_DISCARD_INDICATOR_BOB_AMPLITUDE_FRACTION = 0.18;

/** Bobbing angular speed, in radians per second. */
const LATEST_DISCARD_INDICATOR_BOB_ANGULAR_SPEED = 2.4;

/** Bright cyan accent, distinct from the felt/wood/tile cream-caramel palette. */
const LATEST_DISCARD_INDICATOR_COLOR = new Color(0.15, 0.85, 0.95);

export type LatestDiscardIndicator = {
  readonly entity: Entity;
};

/**
 * Small floating rhomboid (diamond prism, long axis standing vertical) that marks the single most
 * recently played discard, across every seat. It bobs continuously up and down above the discard
 * tile. The caller owns reparenting it onto the current discard tile's pool slot and toggling
 * {@link Entity.enabled}; this factory only builds the mesh, material, entity, and bobbing motion.
 */
export function createLatestDiscardIndicator(app: AppBase): LatestDiscardIndicator {
  const mesh = createRhomboidIndicatorMesh(
    app.graphicsDevice,
    DISCARD_TILE_WORLD_WIDTH * LATEST_DISCARD_INDICATOR_WIDTH_FRACTION,
    DISCARD_TILE_WORLD_WIDTH * LATEST_DISCARD_INDICATOR_HEIGHT_FRACTION,
    DISCARD_TILE_WORLD_WIDTH * LATEST_DISCARD_INDICATOR_THICKNESS_FRACTION,
  );
  const material = createHandTileSolidColorMaterial(LATEST_DISCARD_INDICATOR_COLOR);
  const entity = new Entity('latest-discard-indicator');
  entity.addComponent(PlayCanvasEntityComponentName.Render, {
    meshInstances: [new MeshInstance(mesh, material)],
  });
  entity.enabled = false;

  const baseFloatHeight =
    DISCARD_TILE_WORLD_THICKNESS +
    DISCARD_TILE_WORLD_WIDTH * LATEST_DISCARD_INDICATOR_FLOAT_HEIGHT_FRACTION;
  const bobAmplitude = DISCARD_TILE_WORLD_WIDTH * LATEST_DISCARD_INDICATOR_BOB_AMPLITUDE_FRACTION;
  let elapsedSeconds = 0;
  function handleUpdate(deltaTimeSeconds: number): void {
    elapsedSeconds += deltaTimeSeconds;
    const bobOffset =
      bobAmplitude * Math.sin(elapsedSeconds * LATEST_DISCARD_INDICATOR_BOB_ANGULAR_SPEED);
    entity.setLocalPosition(0, baseFloatHeight + bobOffset, 0);
  }
  app.on('update', handleUpdate);

  return { entity };
}
