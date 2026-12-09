import { DecimalPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import {
  WALL_TILE_TUNING_SLIDER_SPECS,
  WallTileTuningKey,
  type WallTileTuningValues,
} from '@paifu/playcanvas-table';

@Component({
  selector: 'app-table-wall-tile-tuning-debug-panel',
  imports: [DecimalPipe],
  template: `
    <aside class="wall-tuning-panel" aria-label="Wall tile material debug">
      <div class="wall-tuning-panel__header">
        <strong>Wall tile tuning</strong>
        <button type="button" (click)="reset.emit()">Reset</button>
      </div>
      @for (spec of sliderSpecs; track spec.key) {
        <label class="wall-tuning-row">
          <span class="wall-tuning-row__label">{{ spec.label }}</span>
          <input
            type="range"
            [min]="spec.min"
            [max]="spec.max"
            [step]="spec.step"
            [value]="tuningValues()[spec.key]"
            (input)="onSliderInput(spec.key, $event)"
          />
          <span class="wall-tuning-row__value">{{
            tuningValues()[spec.key] | number: '1.2-2'
          }}</span>
        </label>
      }
    </aside>
  `,
  styles: `
    .wall-tuning-panel {
      position: absolute;
      top: 0.5rem;
      left: 0.5rem;
      z-index: 2;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      width: min(18rem, calc(100% - 1rem));
      max-height: calc(100% - 1rem);
      padding: 0.5rem 0.65rem;
      overflow: auto;
      border-radius: 0.35rem;
      background: rgb(18 22 28 / 88%);
      color: #e8eaed;
      font-size: 0.75rem;
      pointer-events: auto;
    }

    .wall-tuning-panel__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin-bottom: 0.15rem;
    }

    .wall-tuning-panel__header button {
      padding: 0.15rem 0.45rem;
      border: 1px solid #5a6270;
      border-radius: 0.25rem;
      background: #2a3038;
      color: inherit;
      cursor: pointer;
      font: inherit;
    }

    .wall-tuning-row {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.15rem 0.35rem;
      align-items: center;
    }

    .wall-tuning-row__label {
      grid-column: 1 / -1;
    }

    .wall-tuning-row input[type='range'] {
      width: 100%;
    }

    .wall-tuning-row__value {
      min-width: 2.5rem;
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class TableWallTileTuningDebugPanelComponent {
  readonly tuningValues = input.required<WallTileTuningValues>();
  readonly tuningChange = output<{ key: WallTileTuningKey; value: number }>();
  readonly reset = output<void>();

  readonly sliderSpecs = WALL_TILE_TUNING_SLIDER_SPECS;

  onSliderInput(key: WallTileTuningKey, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    const value = Number(target.value);
    this.tuningChange.emit({ key, value });
  }
}
