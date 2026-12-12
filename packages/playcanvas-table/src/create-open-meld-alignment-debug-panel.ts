import {
  createDefaultTableOpenMeldTuning,
  getTableOpenMeldTuningValues,
  setTableOpenMeldTuningValues,
  TableOpenMeldTuningKey,
  type TableOpenMeldTuningValues,
} from './table-open-meld-tuning.js';

type OpenMeldAlignmentSliderField = {
  readonly key: TableOpenMeldTuningKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
};

const OPEN_MELD_ALIGNMENT_SLIDER_FIELDS: readonly OpenMeldAlignmentSliderField[] = [
  {
    key: TableOpenMeldTuningKey.AlongPlayerRight,
    label: 'Along player-right',
    min: 0,
    max: 5,
    step: 0.05,
  },
  {
    key: TableOpenMeldTuningKey.AlongTowardSeat,
    label: 'Along toward-seat',
    min: -2,
    max: 2,
    step: 0.05,
  },
];

export type OpenMeldAlignmentDebugPanel = {
  readonly destroy: () => void;
};

/**
 * Floating, always-on-top HTML panel with one slider per {@link TableOpenMeldTuningValues} field,
 * so the first-called meld's corner distance and row offset can be tuned live against the running
 * table scene without a rebuild. Appended next to `canvas` in the DOM; removed on
 * {@link OpenMeldAlignmentDebugPanel.destroy}.
 */
export function createOpenMeldAlignmentDebugPanel(
  canvas: HTMLCanvasElement,
  onTuningChanged: () => void,
): OpenMeldAlignmentDebugPanel {
  const panel = document.createElement('div');
  panel.style.position = 'fixed';
  panel.style.top = '8px';
  panel.style.right = '8px';
  panel.style.zIndex = '1000';
  panel.style.padding = '8px 10px';
  panel.style.background = 'rgba(20, 20, 24, 0.82)';
  panel.style.color = '#eee';
  panel.style.font = '11px sans-serif';
  panel.style.borderRadius = '6px';
  panel.style.minWidth = '180px';
  panel.style.marginTop = '280px';

  const heading = document.createElement('div');
  heading.textContent = 'Open meld alignment';
  heading.style.fontWeight = 'bold';
  heading.style.marginBottom = '6px';
  panel.appendChild(heading);

  function getCurrentTuning(): TableOpenMeldTuningValues {
    return getTableOpenMeldTuningValues();
  }

  function applyFieldChange(
    field: OpenMeldAlignmentSliderField,
    rawValue: number,
    valueLabel: HTMLSpanElement,
  ): void {
    setTableOpenMeldTuningValues({ [field.key]: rawValue });
    valueLabel.textContent = rawValue.toFixed(2);
    onTuningChanged();
  }

  function createSliderRow(field: OpenMeldAlignmentSliderField): HTMLDivElement {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.alignItems = 'center';
    row.style.justifyContent = 'space-between';
    row.style.gap = '6px';
    row.style.marginBottom = '4px';

    const label = document.createElement('label');
    label.textContent = field.label;
    label.style.flex = '0 0 110px';
    row.appendChild(label);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = String(field.min);
    slider.max = String(field.max);
    slider.step = String(field.step);
    slider.value = String(getCurrentTuning()[field.key]);
    slider.style.flex = '1 1 auto';
    row.appendChild(slider);

    const valueLabel = document.createElement('span');
    valueLabel.textContent = getCurrentTuning()[field.key].toFixed(2);
    valueLabel.style.flex = '0 0 32px';
    valueLabel.style.textAlign = 'right';
    row.appendChild(valueLabel);

    slider.addEventListener('input', () => {
      applyFieldChange(field, Number(slider.value), valueLabel);
    });

    return row;
  }

  const resetButton = document.createElement('button');
  resetButton.textContent = 'Reset';
  resetButton.style.marginTop = '4px';
  resetButton.addEventListener('click', () => {
    setTableOpenMeldTuningValues(createDefaultTableOpenMeldTuning());
    renderRows();
    onTuningChanged();
  });

  function renderRows(): void {
    for (const row of Array.from(panel.querySelectorAll('[data-open-meld-alignment-slider-row]'))) {
      row.remove();
    }
    for (const field of OPEN_MELD_ALIGNMENT_SLIDER_FIELDS) {
      const row = createSliderRow(field);
      row.setAttribute('data-open-meld-alignment-slider-row', '');
      panel.insertBefore(row, resetButton);
    }
  }

  panel.appendChild(resetButton);
  renderRows();
  (canvas.parentElement ?? document.body).appendChild(panel);

  return {
    destroy: () => {
      panel.remove();
    },
  };
}
