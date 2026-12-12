import { Color, Entity, MeshInstance, type AppBase } from 'playcanvas';
import { createRhomboidIndicatorMesh } from './create-rhomboid-indicator-mesh.js';
import { createHandTileSolidColorMaterial } from './hand-tile-materials.js';
import { getPlanarYawDegreesFromDirection } from './table-seat-planar-geometry.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import { DISCARD_TILE_WORLD_THICKNESS, DISCARD_TILE_WORLD_WIDTH } from './table-world-layout.js';

export type LatestDiscardIndicatorTuning = {
  /** Horizontal (left/right point-to-point) footprint, in discard-tile widths. */
  readonly widthFraction: number;
  /** Vertical (top/bottom point-to-point) extent, in discard-tile widths; the long axis stands upright. */
  readonly heightFraction: number;
  /** Prism depth (front/back), in discard-tile widths. */
  readonly thicknessFraction: number;
  /** Base gap above the discard tile's top face, in discard-tile widths, before bobbing is applied. */
  readonly floatHeightFraction: number;
  /** Bobbing amplitude, in discard-tile widths, applied on top of the base float height. */
  readonly bobAmplitudeFraction: number;
  /** Bobbing angular speed, in radians per second. */
  readonly bobAngularSpeed: number;
};

export function createDefaultLatestDiscardIndicatorTuning(): LatestDiscardIndicatorTuning {
  return {
    widthFraction: 0.45,
    heightFraction: 0.85,
    thicknessFraction: 0.14,
    floatHeightFraction: 1.4,
    bobAmplitudeFraction: 0.18,
    bobAngularSpeed: 2.4,
  };
}

/** Bright cyan accent, distinct from the felt/wood/tile cream-caramel palette. */
const LATEST_DISCARD_INDICATOR_COLOR = new Color(0.15, 0.85, 0.95);

export type LatestDiscardIndicator = {
  readonly entity: Entity;
  readonly getTuning: () => LatestDiscardIndicatorTuning;
  readonly setTuning: (tuning: LatestDiscardIndicatorTuning) => void;
};

/**
 * Small floating rhomboid (diamond prism, long axis standing vertical) that marks the single most
 * recently played discard, across every seat. It bobs continuously up and down above the discard
 * tile and yaws every frame to face the camera, so the broad face stays visible regardless of
 * which seat's pond it is parented onto. The caller owns reparenting it onto the current discard
 * tile's pool slot and toggling {@link Entity.enabled}; this factory only builds the mesh,
 * material, entity, and per-frame motion.
 */
export function createLatestDiscardIndicator(app: AppBase, camera: Entity): LatestDiscardIndicator {
  const material = createHandTileSolidColorMaterial(LATEST_DISCARD_INDICATOR_COLOR);
  const entity = new Entity('latest-discard-indicator');
  entity.addComponent(PlayCanvasEntityComponentName.Render, { meshInstances: [] });
  entity.enabled = false;

  let tuning = createDefaultLatestDiscardIndicatorTuning();

  function rebuildMesh(): void {
    const mesh = createRhomboidIndicatorMesh(
      app.graphicsDevice,
      DISCARD_TILE_WORLD_WIDTH * tuning.widthFraction,
      DISCARD_TILE_WORLD_WIDTH * tuning.heightFraction,
      DISCARD_TILE_WORLD_WIDTH * tuning.thicknessFraction,
    );
    const render = entity.render;
    if (render !== undefined) {
      render.meshInstances = [new MeshInstance(mesh, material)];
    }
  }
  rebuildMesh();

  let elapsedSeconds = 0;
  function handleUpdate(deltaTimeSeconds: number): void {
    elapsedSeconds += deltaTimeSeconds;
    const baseFloatHeight =
      DISCARD_TILE_WORLD_THICKNESS + DISCARD_TILE_WORLD_WIDTH * tuning.floatHeightFraction;
    const bobAmplitude = DISCARD_TILE_WORLD_WIDTH * tuning.bobAmplitudeFraction;
    const bobOffset = bobAmplitude * Math.sin(elapsedSeconds * tuning.bobAngularSpeed);
    entity.setLocalPosition(0, baseFloatHeight + bobOffset, 0);

    if (!entity.enabled) {
      return;
    }
    const entityPosition = entity.getPosition();
    const cameraPosition = camera.getPosition();
    const yawDegrees = getPlanarYawDegreesFromDirection(
      cameraPosition.x - entityPosition.x,
      cameraPosition.z - entityPosition.z,
      0,
      0,
    );
    entity.setEulerAngles(0, yawDegrees, 0);
  }
  app.on('update', handleUpdate);

  return {
    entity,
    getTuning: () => tuning,
    setTuning: (nextTuning) => {
      tuning = nextTuning;
      rebuildMesh();
    },
  };
}
