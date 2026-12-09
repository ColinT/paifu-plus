import { Component, input, output } from '@angular/core';
import {
  TABLE_CAMERA_TUNING_SLIDER_SPECS,
  TableCameraTuningKey,
  type TableCameraTuningValues,
} from '@paifu/playcanvas-table';

@Component({
  selector: 'app-table-camera-tuning-debug-panel',
  template: `
    <aside class="camera-tuning-panel" aria-label="Table camera debug">
      <div class="camera-tuning-panel__header">
        <strong>Table camera</strong>
        <button type="button" (click)="reset.emit()">Reset</button>
      </div>
      @for (spec of sliderSpecs; track spec.key) {
        <label class="camera-tuning-row">
          <span class="camera-tuning-row__label">{{ spec.label }}</span>
          <input
            type="range"
            [min]="spec.min"
            [max]="spec.max"
            [step]="spec.step"
            [value]="tuningValues()[spec.key]"
            (input)="onSliderInput(spec.key, $event)"
          />
          <input
            class="camera-tuning-row__number"
            type="number"
            [min]="spec.min"
            [max]="spec.max"
            [step]="spec.step"
            [value]="tuningValues()[spec.key]"
            (input)="onSliderInput(spec.key, $event)"
          />
        </label>
      }
    </aside>
  `,
  styles: `
    .camera-tuning-panel {
      position: absolute;
      top: 0.5rem;
      left: 0.5rem;
      z-index: 2;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      width: min(20rem, calc(100% - 1rem));
      max-height: calc(100% - 1rem);
      padding: 0.5rem 0.65rem;
      overflow: auto;
      border-radius: 0.35rem;
      background: rgb(18 22 28 / 88%);
      color: #e8eaed;
      font-size: 0.75rem;
      pointer-events: auto;
    }

    .camera-tuning-panel__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin-bottom: 0.15rem;
    }

    .camera-tuning-panel__header button {
      padding: 0.15rem 0.45rem;
      border: 1px solid #5a6270;
      border-radius: 0.25rem;
      background: #2a3038;
      color: inherit;
      cursor: pointer;
      font: inherit;
    }

    .camera-tuning-row {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.15rem 0.35rem;
      align-items: center;
    }

    .camera-tuning-row__label {
      grid-column: 1 / -1;
    }

    .camera-tuning-row input[type='range'] {
      width: 100%;
    }

    .camera-tuning-row__number {
      box-sizing: border-box;
      width: 4.25rem;
      padding: 0.1rem 0.25rem;
      border: 1px solid #5a6270;
      border-radius: 0.25rem;
      background: #1e2228;
      color: inherit;
      font: inherit;
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
  `,
})
export class TableCameraTuningDebugPanelComponent {
  readonly tuningValues = input.required<TableCameraTuningValues>();
  readonly tuningChange = output<{ key: TableCameraTuningKey; value: number }>();
  readonly reset = output<void>();

  readonly sliderSpecs = TABLE_CAMERA_TUNING_SLIDER_SPECS;

  onSliderInput(key: TableCameraTuningKey, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    if (target.value.trim() === '') {
      return;
    }
    const value = Number(target.value);
    if (!Number.isFinite(value)) {
      return;
    }
    this.tuningChange.emit({ key, value });
  }
}
