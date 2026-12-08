/** Default gap from compass chamfer corner to discard pond anchor (0 = flush). */
export const DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET = 0;

export type TableDiscardAlignmentTuningKey =
  'gapBeyondCompassWidget' | 'anchorOffsetWorldX' | 'anchorOffsetWorldZ';

export type TableDiscardAlignmentTuningValues = Record<TableDiscardAlignmentTuningKey, number>;

export type TableDiscardAlignmentTuningFieldMeta = {
  readonly key: TableDiscardAlignmentTuningKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
};

export const TABLE_DISCARD_ALIGNMENT_TUNING_FIELDS: readonly TableDiscardAlignmentTuningFieldMeta[] =
  [
    {
      key: 'gapBeyondCompassWidget',
      label: 'Discard pond gap beyond compass chamfer',
      min: -0.25,
      max: 0.35,
      step: 0.005,
    },
    {
      key: 'anchorOffsetWorldX',
      label: 'Discard anchor offset world X',
      min: -0.35,
      max: 0.35,
      step: 0.005,
    },
    {
      key: 'anchorOffsetWorldZ',
      label: 'Discard anchor offset world Z',
      min: -0.35,
      max: 0.35,
      step: 0.005,
    },
  ];

export function createDefaultTableDiscardAlignmentTuning(): TableDiscardAlignmentTuningValues {
  return {
    gapBeyondCompassWidget: DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET,
    anchorOffsetWorldX: 0,
    anchorOffsetWorldZ: 0,
  };
}

export type TableDiscardAlignmentTuningController = {
  readonly getValues: () => TableDiscardAlignmentTuningValues;
  readonly setValue: (key: TableDiscardAlignmentTuningKey, value: number) => void;
  readonly subscribe: (listener: () => void) => () => void;
};

export function createTableDiscardAlignmentTuningController(
  initialValues: TableDiscardAlignmentTuningValues = createDefaultTableDiscardAlignmentTuning(),
): TableDiscardAlignmentTuningController {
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

let boundDiscardAlignmentTuningController: TableDiscardAlignmentTuningController | undefined;

export function bindTableDiscardAlignmentTuningController(
  controller: TableDiscardAlignmentTuningController,
): void {
  boundDiscardAlignmentTuningController = controller;
}

export function getTableDiscardAlignmentTuningValues(): TableDiscardAlignmentTuningValues {
  if (boundDiscardAlignmentTuningController === undefined) {
    return createDefaultTableDiscardAlignmentTuning();
  }
  return boundDiscardAlignmentTuningController.getValues();
}
