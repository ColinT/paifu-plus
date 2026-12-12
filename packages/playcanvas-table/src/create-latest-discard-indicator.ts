import { Color, Entity, MeshInstance, type AppBase } from 'playcanvas';
import { createRhomboidIndicatorMesh } from './create-rhomboid-indicator-mesh.js';
import { createHandTileSolidColorMaterial } from './hand-tile-materials.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import {
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_THICKNESS,
  DISCARD_TILE_WORLD_WIDTH,
} from './table-world-layout.js';

/** Point-to-point footprint vs the discard tile it floats above. */
const LATEST_DISCARD_INDICATOR_WIDTH_FRACTION = 0.5;
const LATEST_DISCARD_INDICATOR_DEPTH_FRACTION = 0.5;

/** Prism thickness vs a discard tile's own thickness. */
const LATEST_DISCARD_INDICATOR_THICKNESS_FRACTION = 0.35;

/** Gap above the discard tile's top face, in discard-tile thicknesses. */
const LATEST_DISCARD_INDICATOR_FLOAT_HEIGHT_FRACTION = 1.6;

/** Bright cyan accent, distinct from the felt/wood/tile cream-caramel palette. */
const LATEST_DISCARD_INDICATOR_COLOR = new Color(0.15, 0.85, 0.95);

export type LatestDiscardIndicator = {
  readonly entity: Entity;
};

/**
 * Small floating rhomboid (diamond prism) that marks the single most recently played discard,
 * across every seat. The caller owns reparenting it onto the current discard tile's pool slot and
 * toggling {@link Entity.enabled}; this factory only builds the mesh, material, and entity.
 */
export function createLatestDiscardIndicator(app: AppBase): LatestDiscardIndicator {
  const mesh = createRhomboidIndicatorMesh(
    app.graphicsDevice,
    DISCARD_TILE_WORLD_WIDTH * LATEST_DISCARD_INDICATOR_WIDTH_FRACTION,
    DISCARD_TILE_WORLD_DEPTH * LATEST_DISCARD_INDICATOR_DEPTH_FRACTION,
    DISCARD_TILE_WORLD_THICKNESS * LATEST_DISCARD_INDICATOR_THICKNESS_FRACTION,
  );
  const material = createHandTileSolidColorMaterial(LATEST_DISCARD_INDICATOR_COLOR);
  const entity = new Entity('latest-discard-indicator');
  entity.addComponent(PlayCanvasEntityComponentName.Render, {
    meshInstances: [new MeshInstance(mesh, material)],
  });
  entity.setLocalPosition(
    0,
    DISCARD_TILE_WORLD_THICKNESS * LATEST_DISCARD_INDICATOR_FLOAT_HEIGHT_FRACTION,
    0,
  );
  entity.enabled = false;
  return { entity };
}
