import type { AppBase } from 'playcanvas';

export type TableLightingTuningKey =
  | 'sceneAmbientRed'
  | 'sceneAmbientGreen'
  | 'sceneAmbientBlue'
  | 'sceneExposure'
  | 'cameraClearRed'
  | 'cameraClearGreen'
  | 'cameraClearBlue'
  | 'tableFeltRed'
  | 'tableFeltGreen'
  | 'tableFeltBlue'
  | 'feltSurfaceEmissiveGain'
  | 'handFaceEmissiveRed'
  | 'handFaceEmissiveGreen'
  | 'handFaceEmissiveBlue'
  | 'unlitEmissiveIntensity'
  | 'handUiTintRed'
  | 'handUiTintGreen'
  | 'handUiTintBlue'
  | 'handUiOpacity';

export type TableLightingTuningValues = Record<TableLightingTuningKey, number>;

export function createDefaultTableLightingTuning(): TableLightingTuningValues {
  return {
    sceneAmbientRed: 0,
    sceneAmbientGreen: 0,
    sceneAmbientBlue: 0,
    sceneExposure: 1.2,
    cameraClearRed: 0.2,
    cameraClearGreen: 0.22,
    cameraClearBlue: 0.26,
    tableFeltRed: 0.16,
    tableFeltGreen: 0.55,
    tableFeltBlue: 0.34,
    feltSurfaceEmissiveGain: 1,
    handFaceEmissiveRed: 1,
    handFaceEmissiveGreen: 1,
    handFaceEmissiveBlue: 1,
    unlitEmissiveIntensity: 0.8,
    handUiTintRed: 0.9,
    handUiTintGreen: 0.9,
    handUiTintBlue: 0.9,
    handUiOpacity: 1,
  };
}

export function applyTableLightingToPlayCanvasScene(
  application: AppBase,
  tuning: TableLightingTuningValues,
): void {
  application.scene.ambientLight.set(
    tuning.sceneAmbientRed,
    tuning.sceneAmbientGreen,
    tuning.sceneAmbientBlue,
  );
  application.scene.exposure = tuning.sceneExposure;
}
