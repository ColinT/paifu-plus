import { TableCameraViewKind, type TableCameraViewController } from './table-camera-view.js';
import {
  TABLE_DISCARD_ALIGNMENT_GLOBAL_FIELDS,
  TABLE_DISCARD_ALIGNMENT_SEAT_LABELS,
  TABLE_DISCARD_ALIGNMENT_SEAT_OFFSET_FIELDS,
  TableDiscardAlignmentSeatIndex,
  createDefaultTableDiscardAlignmentTuning,
  type TableDiscardAlignmentGlobalKey,
  type TableDiscardAlignmentSeatOffsetKey,
  type TableDiscardAlignmentTuningController,
  type TableDiscardAlignmentTuningValues,
} from './table-discard-alignment-tuning.js';
import {
  TABLE_LIGHTING_TUNING_FIELDS,
  createDefaultTableLightingTuning,
  type TableLightingTuningController,
  type TableLightingTuningKey,
  type TableLightingTuningValues,
} from './table-lighting-tuning.js';

export type TableSceneDebugPanelOptions = {
  readonly lightingController: TableLightingTuningController;
  readonly mountTarget?: HTMLElement;
  readonly buildStamp?: string;
  readonly alignmentController?: TableDiscardAlignmentTuningController;
  readonly cameraViewController?: TableCameraViewController;
};

export type TableLightingDebugPanelHandle = {
  readonly destroy: () => void;
};

export function createTableLightingDebugPanel(
  controller: TableLightingTuningController,
  mountTarget: HTMLElement = document.body,
  buildStamp?: string,
  extras?: Omit<TableSceneDebugPanelOptions, 'lightingController' | 'mountTarget' | 'buildStamp'>,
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
  title.textContent = 'Table scene debug';
  title.style.cssText = 'margin:0 0 8px;font-size:13px;font-weight:600';
  panel.appendChild(title);

  const unsubscribes: (() => void)[] = [];

  const clamp = (value: number, min: number, max: number): number =>
    Math.min(max, Math.max(min, value));

  if (extras?.cameraViewController !== undefined) {
    const cameraController = extras.cameraViewController;
    const cameraSection = document.createElement('div');
    cameraSection.style.cssText =
      'margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid #3a3f48';

    const cameraHeading = document.createElement('h3');
    cameraHeading.textContent = 'Camera';
    cameraHeading.style.cssText = 'margin:0 0 8px;font-size:12px;font-weight:600';
    cameraSection.appendChild(cameraHeading);

    const topDownLabel = document.createElement('label');
    topDownLabel.style.cssText =
      'display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer';

    const topDownCheckbox = document.createElement('input');
    topDownCheckbox.type = 'checkbox';
    topDownCheckbox.checked = cameraController.getKind() === TableCameraViewKind.TopDown;

    const topDownText = document.createElement('span');
    topDownText.textContent = 'Top-down view (discard alignment)';

    topDownCheckbox.addEventListener('change', () => {
      cameraController.setKind(
        topDownCheckbox.checked ? TableCameraViewKind.TopDown : TableCameraViewKind.Default,
      );
    });

    topDownLabel.appendChild(topDownCheckbox);
    topDownLabel.appendChild(topDownText);
    cameraSection.appendChild(topDownLabel);

    unsubscribes.push(
      cameraController.subscribe(() => {
        topDownCheckbox.checked = cameraController.getKind() === TableCameraViewKind.TopDown;
      }),
    );

    panel.appendChild(cameraSection);
  }

  if (extras?.alignmentController !== undefined) {
    const alignmentController = extras.alignmentController;
    const alignmentSection = document.createElement('div');
    alignmentSection.style.cssText =
      'margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid #3a3f48';

    const alignmentHeading = document.createElement('h3');
    alignmentHeading.textContent = 'Discard compass alignment';
    alignmentHeading.style.cssText = 'margin:0 0 8px;font-size:12px;font-weight:600';
    alignmentSection.appendChild(alignmentHeading);

    const alignmentHint = document.createElement('p');
    alignmentHint.textContent =
      'Gaps split X/Z. Pick a seat and nudge row vs bottom edge independently. Copy JSON when done.';
    alignmentHint.style.cssText = 'margin:0 0 10px;color:#aeb4bc;font-size:11px';
    alignmentSection.appendChild(alignmentHint);

    const globalFieldRows = new Map<
      TableDiscardAlignmentGlobalKey,
      { range: HTMLInputElement; number: HTMLInputElement }
    >();

    const globalHeading = document.createElement('h4');
    globalHeading.textContent = 'All seats (chamfer gap)';
    globalHeading.style.cssText = 'margin:0 0 6px;font-size:11px;font-weight:600';
    alignmentSection.appendChild(globalHeading);

    for (const field of TABLE_DISCARD_ALIGNMENT_GLOBAL_FIELDS) {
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

      const commitGlobal = (raw: number): void => {
        const next = clamp(raw, field.min, field.max);
        range.value = String(next);
        number.value = String(next);
        alignmentController.setGlobalValue(field.key, next);
      };

      range.addEventListener('input', () => {
        commitGlobal(Number(range.value));
      });
      number.addEventListener('change', () => {
        commitGlobal(Number(number.value));
      });

      controlRow.appendChild(range);
      controlRow.appendChild(number);
      row.appendChild(controlRow);
      alignmentSection.appendChild(row);
      globalFieldRows.set(field.key, { range, number });
    }

    let selectedSeatIndex = TableDiscardAlignmentSeatIndex.East;

    const seatHeading = document.createElement('h4');
    seatHeading.textContent = 'Per-seat offsets';
    seatHeading.style.cssText = 'margin:12px 0 6px;font-size:11px;font-weight:600';
    alignmentSection.appendChild(seatHeading);

    const seatLabel = document.createElement('label');
    seatLabel.textContent = 'Seat to tune';
    seatLabel.style.cssText = 'display:block;margin-bottom:4px;font-size:11px';
    alignmentSection.appendChild(seatLabel);

    const seatSelect = document.createElement('select');
    seatSelect.style.cssText =
      'width:100%;margin-bottom:10px;padding:6px 8px;border:1px solid #4a5058;border-radius:4px;background:#0f1114;color:#e8eaed';

    for (const seat of [
      TableDiscardAlignmentSeatIndex.East,
      TableDiscardAlignmentSeatIndex.South,
      TableDiscardAlignmentSeatIndex.West,
      TableDiscardAlignmentSeatIndex.North,
    ]) {
      const option = document.createElement('option');
      option.value = String(seat);
      option.textContent = TABLE_DISCARD_ALIGNMENT_SEAT_LABELS[seat];
      seatSelect.appendChild(option);
    }
    alignmentSection.appendChild(seatSelect);

    const seatFieldRows = new Map<
      TableDiscardAlignmentSeatOffsetKey,
      { range: HTMLInputElement; number: HTMLInputElement }
    >();

    for (const field of TABLE_DISCARD_ALIGNMENT_SEAT_OFFSET_FIELDS) {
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

      const commitSeat = (raw: number): void => {
        const next = clamp(raw, field.min, field.max);
        range.value = String(next);
        number.value = String(next);
        alignmentController.setSeatOffsetValue(selectedSeatIndex, field.key, next);
      };

      range.addEventListener('input', () => {
        commitSeat(Number(range.value));
      });
      number.addEventListener('change', () => {
        commitSeat(Number(number.value));
      });

      controlRow.appendChild(range);
      controlRow.appendChild(number);
      row.appendChild(controlRow);
      alignmentSection.appendChild(row);
      seatFieldRows.set(field.key, { range, number });
    }

    const syncAlignmentFromController = (values: TableDiscardAlignmentTuningValues): void => {
      for (const field of TABLE_DISCARD_ALIGNMENT_GLOBAL_FIELDS) {
        const inputs = globalFieldRows.get(field.key);
        if (inputs === undefined) {
          continue;
        }
        const value = values[field.key];
        inputs.range.value = String(value);
        inputs.number.value = String(value);
      }
      const seatOffsets = values.seatOffsets[selectedSeatIndex];
      for (const field of TABLE_DISCARD_ALIGNMENT_SEAT_OFFSET_FIELDS) {
        const inputs = seatFieldRows.get(field.key);
        if (inputs === undefined) {
          continue;
        }
        const value = seatOffsets[field.key];
        inputs.range.value = String(value);
        inputs.number.value = String(value);
      }
    };

    seatSelect.addEventListener('change', () => {
      selectedSeatIndex = Number(seatSelect.value) as TableDiscardAlignmentSeatIndex;
      syncAlignmentFromController(alignmentController.getValues());
    });

    syncAlignmentFromController(alignmentController.getValues());
    unsubscribes.push(
      alignmentController.subscribe(() => {
        syncAlignmentFromController(alignmentController.getValues());
      }),
    );

    const copyAlignmentButton = document.createElement('button');
    copyAlignmentButton.type = 'button';
    copyAlignmentButton.textContent = 'Copy alignment JSON';
    copyAlignmentButton.style.cssText =
      'width:100%;padding:6px 8px;border:1px solid #5c6370;border-radius:4px;background:#2a2f38;color:#e8eaed;cursor:pointer';

    copyAlignmentButton.addEventListener('click', async () => {
      const json = JSON.stringify(alignmentController.getValues(), null, 2);
      try {
        await navigator.clipboard.writeText(json);
        copyAlignmentButton.textContent = 'Copied!';
        window.setTimeout(() => {
          copyAlignmentButton.textContent = 'Copy alignment JSON';
        }, 1500);
      } catch {
        copyAlignmentButton.textContent = 'Copy failed';
      }
    });

    const resetAlignmentButton = document.createElement('button');
    resetAlignmentButton.type = 'button';
    resetAlignmentButton.textContent = 'Reset alignment';
    resetAlignmentButton.style.cssText = copyAlignmentButton.style.cssText;
    resetAlignmentButton.style.marginTop = '8px';
    resetAlignmentButton.addEventListener('click', () => {
      const fresh = createDefaultTableDiscardAlignmentTuning();
      alignmentController.setGlobalValue('gapAlongCornerSignX', fresh.gapAlongCornerSignX);
      alignmentController.setGlobalValue('gapAlongCornerSignZ', fresh.gapAlongCornerSignZ);
      alignmentController.setGlobalValue(
        'tsumogiriFaceEmissiveGain',
        fresh.tsumogiriFaceEmissiveGain,
      );
      alignmentController.setGlobalValue('discardColumnGap', fresh.discardColumnGap);
      alignmentController.setGlobalValue('discardRowGap', fresh.discardRowGap);
      for (const seat of [
        TableDiscardAlignmentSeatIndex.East,
        TableDiscardAlignmentSeatIndex.South,
        TableDiscardAlignmentSeatIndex.West,
        TableDiscardAlignmentSeatIndex.North,
      ]) {
        const offsets = fresh.seatOffsets[seat];
        alignmentController.setSeatOffsetValue(seat, 'alongPlayerRight', offsets.alongPlayerRight);
        alignmentController.setSeatOffsetValue(seat, 'alongTowardSeat', offsets.alongTowardSeat);
      }
    });

    alignmentSection.appendChild(copyAlignmentButton);
    alignmentSection.appendChild(resetAlignmentButton);
    panel.appendChild(alignmentSection);
  }

  const lightingHeading = document.createElement('h3');
  lightingHeading.textContent = 'Lighting';
  lightingHeading.style.cssText = 'margin:0 0 8px;font-size:12px;font-weight:600';
  panel.appendChild(lightingHeading);

  if (buildStamp !== undefined && buildStamp.length > 0) {
    const buildLine = document.createElement('p');
    buildLine.textContent = `Build: ${buildStamp}`;
    buildLine.style.cssText =
      'margin:0 0 8px;color:#8fd18f;font-size:11px;font-family:ui-monospace,monospace';
    panel.appendChild(buildLine);
  }

  const hint = document.createElement('p');
  hint.textContent = 'Adjust lighting, then copy JSON and send the numbers.';
  hint.style.cssText = 'margin:0 0 10px;color:#aeb4bc;font-size:11px';
  panel.appendChild(hint);

  const fieldRows = new Map<
    TableLightingTuningKey,
    { range: HTMLInputElement; number: HTMLInputElement }
  >();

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
      for (const unsubscribeExtra of unsubscribes) {
        unsubscribeExtra();
      }
      panel.remove();
    },
  };
}
