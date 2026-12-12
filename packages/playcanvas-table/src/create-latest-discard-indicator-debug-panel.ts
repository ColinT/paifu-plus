import type { AppBase } from 'playcanvas';
import {
  createDefaultLatestDiscardIndicatorTuning,
  type LatestDiscardIndicator,
  type LatestDiscardIndicatorTuning,
} from './create-latest-discard-indicator.js';
import {
  LatestDiscardIndicatorAnchorKind,
  type LatestDiscardIndicatorAnchor,
} from './latest-discard-tracking.js';

export type LatestDiscardIndicatorDebugState = {
  readonly latestDiscardAnchor: LatestDiscardIndicatorAnchor | null;
  readonly poolSlotCount: number;
};

type LatestDiscardIndicatorSliderField = {
  readonly key: keyof LatestDiscardIndicatorTuning;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
};

const LATEST_DISCARD_INDICATOR_SLIDER_FIELDS: readonly LatestDiscardIndicatorSliderField[] = [
  { key: 'widthFraction', label: 'Width', min: 0.1, max: 1.5, step: 0.01 },
  { key: 'heightFraction', label: 'Height', min: 0.1, max: 2, step: 0.01 },
  { key: 'floatHeightFraction', label: 'Float height', min: 0, max: 4, step: 0.05 },
  { key: 'bobAmplitudeFraction', label: 'Bob amplitude', min: 0, max: 1, step: 0.01 },
  { key: 'bobAngularSpeed', label: 'Bob speed', min: 0, max: 8, step: 0.1 },
  { key: 'hueDegrees', label: 'Hue', min: 0, max: 360, step: 1 },
  { key: 'saturationFraction', label: 'Saturation', min: 0, max: 1, step: 0.01 },
  { key: 'valueFraction', label: 'Value', min: 0, max: 1, step: 0.01 },
];

export type LatestDiscardIndicatorDebugPanel = {
  readonly destroy: () => void;
};

/**
 * Floating, always-on-top HTML panel with one slider per {@link LatestDiscardIndicatorTuning}
 * field, so the latest-discard marker's size, float height, and bobbing can be tuned live against
 * the running table scene without a rebuild. Appended next to `canvas` in the DOM; removed on
 * {@link LatestDiscardIndicatorDebugPanel.destroy}.
 */
export function createLatestDiscardIndicatorDebugPanel(
  app: AppBase,
  canvas: HTMLCanvasElement,
  indicator: LatestDiscardIndicator,
  getDebugState: () => LatestDiscardIndicatorDebugState,
): LatestDiscardIndicatorDebugPanel {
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

  const heading = document.createElement('div');
  heading.textContent = 'Latest discard indicator';
  heading.style.fontWeight = 'bold';
  heading.style.marginBottom = '6px';
  panel.appendChild(heading);

  const statusLine = document.createElement('div');
  statusLine.style.marginBottom = '6px';
  statusLine.style.opacity = '0.85';
  statusLine.style.whiteSpace = 'pre';
  panel.appendChild(statusLine);

  function formatStatusLine(): string {
    const entity = indicator.entity;
    const position = entity.getPosition();
    const parentName = entity.parent?.name ?? '(unparented)';
    const coordinates = `${position.x.toFixed(2)}, ${position.y.toFixed(2)}, ${position.z.toFixed(2)}`;
    const debugState = getDebugState();
    const anchor = debugState.latestDiscardAnchor;
    const locationText =
      anchor === null
        ? 'null'
        : anchor.kind === LatestDiscardIndicatorAnchorKind.Pond
          ? `pond: seat ${anchor.seatIndex}, discard ${anchor.discardIndex}`
          : `meld: seat ${anchor.seatIndex}, meld ${anchor.meldIndex}, tile ${anchor.tileIndex}`;
    return [
      `enabled: ${entity.enabled}`,
      `parent: ${parentName}`,
      `world pos: ${coordinates}`,
      `location: ${locationText}`,
      `pool slots: ${debugState.poolSlotCount}`,
    ].join('\n');
  }

  let statusAnimationFrameId: number | undefined;
  function updateStatusLine(): void {
    statusLine.textContent = formatStatusLine();
    statusAnimationFrameId = requestAnimationFrame(updateStatusLine);
  }
  updateStatusLine();

  function getCurrentTuning(): LatestDiscardIndicatorTuning {
    return indicator.getTuning();
  }

  function applyFieldChange(
    field: LatestDiscardIndicatorSliderField,
    rawValue: number,
    valueLabel: HTMLSpanElement,
  ): void {
    const nextTuning: LatestDiscardIndicatorTuning = {
      ...getCurrentTuning(),
      [field.key]: rawValue,
    };
    indicator.setTuning(nextTuning);
    valueLabel.textContent = rawValue.toFixed(2);
  }

  function createSliderRow(field: LatestDiscardIndicatorSliderField): HTMLDivElement {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.alignItems = 'center';
    row.style.justifyContent = 'space-between';
    row.style.gap = '6px';
    row.style.marginBottom = '4px';

    const label = document.createElement('label');
    label.textContent = field.label;
    label.style.flex = '0 0 90px';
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
    indicator.setTuning(createDefaultLatestDiscardIndicatorTuning());
    renderRows();
  });

  function renderRows(): void {
    for (const row of Array.from(panel.querySelectorAll('[data-latest-discard-slider-row]'))) {
      row.remove();
    }
    for (const field of LATEST_DISCARD_INDICATOR_SLIDER_FIELDS) {
      const row = createSliderRow(field);
      row.setAttribute('data-latest-discard-slider-row', '');
      panel.insertBefore(row, resetButton);
    }
  }

  const forceShowButton = document.createElement('button');
  forceShowButton.textContent = 'Force show at table center';
  forceShowButton.style.marginTop = '4px';
  forceShowButton.style.marginLeft = '4px';
  forceShowButton.addEventListener('click', () => {
    app.root.addChild(indicator.entity);
    indicator.entity.setPosition(0, 1, 0);
    indicator.entity.enabled = true;
  });

  panel.appendChild(resetButton);
  panel.appendChild(forceShowButton);
  renderRows();
  (canvas.parentElement ?? document.body).appendChild(panel);

  return {
    destroy: () => {
      if (statusAnimationFrameId !== undefined) {
        cancelAnimationFrame(statusAnimationFrameId);
      }
      panel.remove();
    },
  };
}
