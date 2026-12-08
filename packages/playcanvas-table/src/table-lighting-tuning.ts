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

export type TableLightingTuningFieldMeta = {
  readonly key: TableLightingTuningKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
};

export const TABLE_LIGHTING_TUNING_FIELDS: readonly TableLightingTuningFieldMeta[] = [
  { key: 'sceneAmbientRed', label: 'Scene ambient red', min: 0, max: 1, step: 0.01 },
  { key: 'sceneAmbientGreen', label: 'Scene ambient green', min: 0, max: 1, step: 0.01 },
  { key: 'sceneAmbientBlue', label: 'Scene ambient blue', min: 0, max: 1, step: 0.01 },
  { key: 'sceneExposure', label: 'Scene exposure', min: 0, max: 3, step: 0.01 },
  { key: 'cameraClearRed', label: 'Camera clear color red', min: 0, max: 1, step: 0.01 },
  { key: 'cameraClearGreen', label: 'Camera clear color green', min: 0, max: 1, step: 0.01 },
  { key: 'cameraClearBlue', label: 'Camera clear color blue', min: 0, max: 1, step: 0.01 },
  { key: 'tableFeltRed', label: 'Table felt emissive red', min: 0, max: 1, step: 0.01 },
  { key: 'tableFeltGreen', label: 'Table felt emissive green', min: 0, max: 1, step: 0.01 },
  { key: 'tableFeltBlue', label: 'Table felt emissive blue', min: 0, max: 1, step: 0.01 },
  {
    key: 'feltSurfaceEmissiveGain',
    label: 'Felt-surface texture emissive gain (compass)',
    min: 0,
    max: 2,
    step: 0.01,
  },
  {
    key: 'handFaceEmissiveRed',
    label: '3D hand face emissive red (discards)',
    min: 0,
    max: 2,
    step: 0.01,
  },
  {
    key: 'handFaceEmissiveGreen',
    label: '3D hand face emissive green (discards)',
    min: 0,
    max: 2,
    step: 0.01,
  },
  {
    key: 'handFaceEmissiveBlue',
    label: '3D hand face emissive blue (discards)',
    min: 0,
    max: 2,
    step: 0.01,
  },
  {
    key: 'unlitEmissiveIntensity',
    label: 'Unlit material emissive intensity',
    min: 0,
    max: 3,
    step: 0.01,
  },
  { key: 'handUiTintRed', label: 'Hand UI tile tint red', min: 0, max: 2, step: 0.01 },
  { key: 'handUiTintGreen', label: 'Hand UI tile tint green', min: 0, max: 2, step: 0.01 },
  { key: 'handUiTintBlue', label: 'Hand UI tile tint blue', min: 0, max: 2, step: 0.01 },
  { key: 'handUiOpacity', label: 'Hand UI tile opacity', min: 0, max: 1, step: 0.01 },
];

export function createDefaultTableLightingTuning(): TableLightingTuningValues {
  return {
    sceneAmbientRed: 0.45,
    sceneAmbientGreen: 0.48,
    sceneAmbientBlue: 0.52,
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
    unlitEmissiveIntensity: 1,
    handUiTintRed: 1,
    handUiTintGreen: 1,
    handUiTintBlue: 1,
    handUiOpacity: 1,
  };
}

export type TableLightingTuningController = {
  readonly getValues: () => TableLightingTuningValues;
  readonly setValue: (key: TableLightingTuningKey, value: number) => void;
  readonly subscribe: (listener: () => void) => () => void;
};

export function createTableLightingTuningController(
  initialValues: TableLightingTuningValues = createDefaultTableLightingTuning(),
): TableLightingTuningController {
  const values = { ...initialValues };
  const listeners = new Set<() => void>();

  return {
    getValues: () => ({ ...values }),
    setValue: (key, value) => {
      values[key] = value;
      for (const listener of listeners) {
        listener();
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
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
