import {
  TABLE_LIGHTING_TUNING_FIELDS,
  createDefaultTableLightingTuning,
  type TableLightingTuningController,
  type TableLightingTuningKey,
  type TableLightingTuningValues,
} from './table-lighting-tuning.js';

export type TableLightingDebugPanelHandle = {
  readonly destroy: () => void;
};

export function createTableLightingDebugPanel(
  controller: TableLightingTuningController,
  mountTarget: HTMLElement = document.body,
  buildStamp?: string,
): TableLightingDebugPanelHandle {
  const panel = document.createElement('aside');
  panel.setAttribute('data-paifu-table-lighting-debug', '');
  panel.style.cssText = [
    'position:fixed',
    'top:72px',
    'right:12px',
    'z-index:10000',
    'width:min(360px, calc(100vw - 24px))',
    'max-height:calc(100vh - 96px)',
    'overflow:auto',
    'padding:12px 14px',
    'background:rgba(18,20,24,0.94)',
    'color:#e8eaed',
    'font:12px/1.4 system-ui,Segoe UI,sans-serif',
    'border:1px solid #4a5058',
    'border-radius:8px',
    'box-shadow:0 8px 24px rgba(0,0,0,0.35)',
  ].join(';');

  const title = document.createElement('h2');
  title.textContent = 'Table lighting tuning';
  title.style.cssText = 'margin:0 0 8px;font-size:13px;font-weight:600';
  panel.appendChild(title);

  if (buildStamp !== undefined && buildStamp.length > 0) {
    const buildLine = document.createElement('p');
    buildLine.textContent = `Build: ${buildStamp}`;
    buildLine.style.cssText =
      'margin:0 0 8px;color:#8fd18f;font-size:11px;font-family:ui-monospace,monospace';
    panel.appendChild(buildLine);
  }

  const hint = document.createElement('p');
  hint.textContent = 'Adjust values, then copy JSON and send the numbers.';
  hint.style.cssText = 'margin:0 0 10px;color:#aeb4bc;font-size:11px';
  panel.appendChild(hint);

  const fieldRows = new Map<
    TableLightingTuningKey,
    { range: HTMLInputElement; number: HTMLInputElement }
  >();

  const clamp = (value: number, min: number, max: number): number =>
    Math.min(max, Math.max(min, value));

  for (const field of TABLE_LIGHTING_TUNING_FIELDS) {
    const row = document.createElement('div');
    row.style.cssText = 'display:grid;grid-template-columns:1fr;gap:4px;margin-bottom:10px';

    const label = document.createElement('label');
    label.textContent = field.label;
    label.style.fontSize = '11px';
    row.appendChild(label);

    const controlRow = document.createElement('div');
    controlRow.style.cssText =
      'display:grid;grid-template-columns:1fr 72px;gap:8px;align-items:center';

    const range = document.createElement('input');
    range.type = 'range';
    range.min = String(field.min);
    range.max = String(field.max);
    range.step = String(field.step);
    range.style.width = '100%';

    const number = document.createElement('input');
    number.type = 'number';
    number.min = String(field.min);
    number.max = String(field.max);
    number.step = String(field.step);
    number.style.cssText =
      'width:100%;padding:4px 6px;border:1px solid #4a5058;border-radius:4px;background:#0f1114;color:#e8eaed';

    const commit = (raw: number): void => {
      const next = clamp(raw, field.min, field.max);
      range.value = String(next);
      number.value = String(next);
      controller.setValue(field.key, next);
    };

    range.addEventListener('input', () => {
      commit(Number(range.value));
    });
    number.addEventListener('change', () => {
      commit(Number(number.value));
    });

    controlRow.appendChild(range);
    controlRow.appendChild(number);
    row.appendChild(controlRow);
    panel.appendChild(row);
    fieldRows.set(field.key, { range, number });
  }

  const syncFromController = (values: TableLightingTuningValues): void => {
    for (const field of TABLE_LIGHTING_TUNING_FIELDS) {
      const inputs = fieldRows.get(field.key);
      if (inputs === undefined) {
        continue;
      }
      const value = values[field.key];
      inputs.range.value = String(value);
      inputs.number.value = String(value);
    }
  };

  syncFromController(controller.getValues());
  const unsubscribe = controller.subscribe(() => {
    syncFromController(controller.getValues());
  });

  const buttonRow = document.createElement('div');
  buttonRow.style.cssText = 'display:flex;gap:8px;margin-top:4px';

  const copyButton = document.createElement('button');
  copyButton.type = 'button';
  copyButton.textContent = 'Copy JSON';
  copyButton.style.cssText =
    'flex:1;padding:6px 8px;border:1px solid #5c6370;border-radius:4px;background:#2a2f38;color:#e8eaed;cursor:pointer';

  const resetButton = document.createElement('button');
  resetButton.type = 'button';
  resetButton.textContent = 'Reset defaults';
  resetButton.style.cssText = copyButton.style.cssText;

  copyButton.addEventListener('click', async () => {
    const json = JSON.stringify(controller.getValues(), null, 2);
    try {
      await navigator.clipboard.writeText(json);
      copyButton.textContent = 'Copied!';
      window.setTimeout(() => {
        copyButton.textContent = 'Copy JSON';
      }, 1500);
    } catch {
      copyButton.textContent = 'Copy failed';
    }
  });

  resetButton.addEventListener('click', () => {
    const fresh = createDefaultTableLightingTuning();
    for (const field of TABLE_LIGHTING_TUNING_FIELDS) {
      controller.setValue(field.key, fresh[field.key]);
    }
  });

  buttonRow.appendChild(copyButton);
  buttonRow.appendChild(resetButton);
  panel.appendChild(buttonRow);

  mountTarget.appendChild(panel);

  return {
    destroy: () => {
      unsubscribe();
      panel.remove();
    },
  };
}
