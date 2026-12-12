import { Entity, MeshInstance, type AppBase } from 'playcanvas';
import { createSquareBipyramidIndicatorMesh } from './create-square-bipyramid-indicator-mesh.js';
import {
  createHandTileSolidColorMaterial,
  setHandTileSolidColorMaterial,
} from './hand-tile-materials.js';
import { getRgbColorFromHsv } from './hsv-color.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import { DISCARD_TILE_WORLD_THICKNESS, DISCARD_TILE_WORLD_WIDTH } from './table-world-layout.js';

export type LatestDiscardIndicatorTuning = {
  /** Square base footprint (point-to-point, both horizontal axes equally), in discard-tile widths. */
  readonly widthFraction: number;
  /** Apex-to-apex (top/bottom point-to-point) extent, in discard-tile widths; stands upright. */
  readonly heightFraction: number;
  /** Base gap above the discard tile's top face, in discard-tile widths, before bobbing is applied. */
  readonly floatHeightFraction: number;
  /** Bobbing amplitude, in discard-tile widths, applied on top of the base float height. */
  readonly bobAmplitudeFraction: number;
  /** Bobbing angular speed, in radians per second. */
  readonly bobAngularSpeed: number;
  /** Accent color hue, in degrees (0–360). */
  readonly hueDegrees: number;
  /** Accent color saturation, as a 0–1 fraction. */
  readonly saturationFraction: number;
  /** Accent color value (brightness), as a 0–1 fraction. */
  readonly valueFraction: number;
};

/** Bright cyan accent by default, distinct from the felt/wood/tile cream-caramel palette. */
export function createDefaultLatestDiscardIndicatorTuning(): LatestDiscardIndicatorTuning {
  return {
    widthFraction: 0.3,
    heightFraction: 0.85,
    floatHeightFraction: 1.15,
    bobAmplitudeFraction: 0.18,
    bobAngularSpeed: 2.4,
    hueDegrees: 187,
    saturationFraction: 0.84,
    valueFraction: 0.95,
  };
}

export type LatestDiscardIndicator = {
  readonly entity: Entity;
  readonly getTuning: () => LatestDiscardIndicatorTuning;
  readonly setTuning: (tuning: LatestDiscardIndicatorTuning) => void;
};

/**
 * Small floating square bipyramid (two square pyramids glued base-to-base, apexes standing
 * vertical) that marks the single most recently played discard, across every seat. It is
 * centered on top of the discard tile and bobs continuously up and down; it does not billboard,
 * so it keeps whatever yaw the discard tile's pool slot has (same as every other tile on that
 * pond) — its square-bipyramid shape foreshortens correctly from any angle without needing to
 * face the camera. The caller owns reparenting it onto the current discard tile's pool slot and
 * toggling {@link Entity.enabled}; this factory only builds the mesh, material, entity, and
 * bobbing motion.
 */
export function createLatestDiscardIndicator(app: AppBase): LatestDiscardIndicator {
  let tuning = createDefaultLatestDiscardIndicatorTuning();
  const material = createHandTileSolidColorMaterial(
    getRgbColorFromHsv(tuning.hueDegrees, tuning.saturationFraction, tuning.valueFraction),
  );
  const entity = new Entity('latest-discard-indicator');
  entity.addComponent(PlayCanvasEntityComponentName.Render, { meshInstances: [] });
  entity.enabled = false;

  function rebuildMesh(): void {
    const mesh = createSquareBipyramidIndicatorMesh(
      app.graphicsDevice,
      DISCARD_TILE_WORLD_WIDTH * tuning.widthFraction,
      DISCARD_TILE_WORLD_WIDTH * tuning.heightFraction,
    );
    const render = entity.render;
    if (render !== undefined) {
      render.meshInstances = [new MeshInstance(mesh, material)];
    }
  }
  rebuildMesh();

  function rebuildColor(): void {
    setHandTileSolidColorMaterial(
      material,
      getRgbColorFromHsv(tuning.hueDegrees, tuning.saturationFraction, tuning.valueFraction),
    );
  }

  let elapsedSeconds = 0;
  function handleUpdate(deltaTimeSeconds: number): void {
    elapsedSeconds += deltaTimeSeconds;
    const baseFloatHeight =
      DISCARD_TILE_WORLD_THICKNESS + DISCARD_TILE_WORLD_WIDTH * tuning.floatHeightFraction;
    const bobAmplitude = DISCARD_TILE_WORLD_WIDTH * tuning.bobAmplitudeFraction;
    const bobOffset = bobAmplitude * Math.sin(elapsedSeconds * tuning.bobAngularSpeed);
    entity.setLocalPosition(0, baseFloatHeight + bobOffset, 0);
  }
  app.on('update', handleUpdate);

  return {
    entity,
    getTuning: () => tuning,
    setTuning: (nextTuning) => {
      tuning = nextTuning;
      rebuildMesh();
      rebuildColor();
    },
  };
}
